import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MissingFilesError } from '../errors';
import { createTempDir, initRepository } from '../utils/test';
import { backup, type BackupMessage } from './backup';

describe('backup', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await createTempDir();

    await initRepository(join(dir, 'repository'));
    await writeFile(join(dir, 'test-file'), 'test');
  });

  it('adds test files successfully', async () => {
    const event = vi.fn();
    const { total_files_processed } = await backup()
      .verbose()
      .repository(join(dir, 'repository'))
      .password('password')
      .addFile(join(dir, 'test-file'))
      .on('event', event)
      .run();

    expect(total_files_processed).toBe(1);

    expect(event).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: 'verbose_status',
        action: 'new',
      }),
    );

    expect(event).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: 'verbose_status',
        action: 'scan_finished',
      }),
    );

    expect(event).toHaveBeenCalledWith(
      expect.objectContaining({
        message_type: 'summary',
      }),
    );
  });

  it('reports excluded items at verbosity 2', async () => {
    const event = vi.fn();
    const sourceDir = join(dir, 'source');
    await mkdir(sourceDir);
    await writeFile(join(sourceDir, 'kept'), 'kept');
    await writeFile(join(sourceDir, 'excluded.skip'), 'skip');

    const { total_files_processed } = await backup()
      .verbose(2)
      .repository(join(dir, 'repository'))
      .password('password')
      .exclude('*.skip')
      .addFile(sourceDir)
      .on('event', event)
      .run();

    expect(total_files_processed).toBe(1);
    expect(event).toHaveBeenCalledWith({ message_type: 'excluded_item', item: join(sourceDir, 'excluded.skip') });
  });

  it('skips message types and verbose actions it does not know', () => {
    const builder = backup();

    expect(builder.setFilter(JSON.stringify({ message_type: 'from_a_newer_restic', item: 'file' }))).toBe(false);
    expect(
      builder.setFilter(
        JSON.stringify({ message_type: 'verbose_status', action: 'from_a_newer_restic', item: 'file' }),
      ),
    ).toBe(false);
    expect(builder.setFilter(JSON.stringify({ message_type: 'excluded_item', item: 'file' }))).toBe(true);
  });

  it('still rejects malformed output', () => {
    const builder = backup();

    expect(builder.setFilter('not json')).toBe(true);
    expect(builder.setFilter(JSON.stringify({ message_type: 'summary' }))).toBe(true);
    expect(() => builder.parse({ message_type: 'summary' } as BackupMessage)).toThrowError();
  });

  it('keeps the files and bytes a resumed backup did not read again', () => {
    const builder = backup();
    const resumed = { files_resumed: 3, bytes_resumed: 4096 };
    const status = { message_type: 'status', percent_done: 0.5, ...resumed } as const;
    const summary = {
      message_type: 'summary',
      dry_run: false,
      files_new: 3,
      files_changed: 0,
      files_unmodified: 0,
      dirs_new: 1,
      dirs_changed: 0,
      dirs_unmodified: 0,
      data_blobs: 0,
      tree_blobs: 1,
      data_added: 0,
      data_added_packed: 0,
      total_files_processed: 3,
      total_bytes_processed: 4096,
      backup_start: new Date('2026-12-18T00:00:00Z'),
      backup_end: new Date('2026-12-18T00:01:00Z'),
      total_duration: 60,
      ...resumed,
    } as const;

    expect(builder.parse(status)).toMatchObject(resumed);
    expect(builder.parse(summary)).toMatchObject(resumed);
  });

  it('passes the walk concurrency to restic', () => {
    const args = backup().walkConcurrency(16).addFile(join(dir, 'test-file')).toArgs();

    expect(args[args.indexOf('--walk-concurrency') + 1]).toBe('16');
  });

  it('refuses to continue with no files', () => {
    expect(() => backup().repository(join(dir, 'repository')).password('password').validate()).toThrowError(
      new MissingFilesError(),
    );
  });

  it('fails to open non-existent repository', async () => {
    await expect(
      backup().repository(join(dir, 'missing-repository')).password('password').addFile(join(dir, 'test-file')).run(),
    ).rejects.toEqual(
      expect.objectContaining({
        message: expect.stringContaining('Fatal: repository does not exist: unable to open config file'),
      }),
    );
  });

  it('fails to open repository with wrong password', async () => {
    await expect(
      backup().repository(join(dir, 'repository')).password('wrong-password').addFile(join(dir, 'test-file')).run(),
    ).rejects.toEqual(
      expect.objectContaining({
        message: expect.stringContaining('Fatal: wrong password or no key found'),
      }),
    );
  });

  it('fails when a source file could not be read', async () => {
    await expect(
      backup()
        .repository(join(dir, 'repository'))
        .password('password')
        .addFile(join(dir, 'test-file'))
        .addFile(join(dir, 'missing-file'))
        .run(),
    ).rejects.toEqual(
      expect.objectContaining({
        message: expect.stringContaining(
          'Restic exited with code 3: Warning: at least one source file could not be read',
        ),
      }),
    );
  });

  it('fails to add only non-existent files', async () => {
    await expect(
      backup().repository(join(dir, 'repository')).password('password').addFile(join(dir, 'missing-file')).run(),
    ).rejects.toEqual(
      expect.objectContaining({
        message: expect.stringContaining('Fatal: all source directories/files do not exist'),
      }),
    );
  });

  it.todo('fails to read source data');

  it('rejects immediately when the signal is already aborted', async () => {
    const reason = new Error('pre-aborted');
    const ac = new AbortController();
    ac.abort(reason);

    await expect(
      backup()
        .repository(join(dir, 'repository'))
        .password('password')
        .signal(ac.signal)
        .addFile(join(dir, 'test-file'))
        .run(),
    ).rejects.toBe(reason);
  });

  it('aborts a running backup with the signal reason', async () => {
    const sourceDir = join(dir, 'source');
    await mkdir(sourceDir);
    await Promise.all(
      Array.from({ length: 2000 }, (_, i) => writeFile(join(sourceDir, `file-${i}.txt`), `content ${i}`)),
    );

    const ac = new AbortController();
    const reason = new Error('user-canceled');

    await expect(
      backup()
        .repository(join(dir, 'repository'))
        .password('password')
        .signal(ac.signal)
        .addFile(sourceDir)
        .on('event', () => ac.abort(reason))
        .run(),
    ).rejects.toBe(reason);
  });
});
