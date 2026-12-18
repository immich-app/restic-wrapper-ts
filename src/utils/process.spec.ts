import { describe, expect, it, vitest } from 'vitest';

import { execFile, type ChildProcess } from 'node:child_process';
import { open, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { check, init, keyAdd, stats } from '../commands';
import {
  ResticCommandFailedError,
  ResticFailedToLockRepositoryError,
  ResticRepositoryDoesNotExistError,
  ResticWrongPasswordError,
} from '../errors';
import { ArgumentBuilder } from './args';
import { restic, spawnRestic } from './process';
import { createTempDir, initRepository } from './test';

async function fakeRestic(script: string) {
  const bin = await createTempDir();
  await writeFile(join(bin, 'restic'), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  return bin;
}

describe('wrapper', () => {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  type Data = {};

  it('handles runtime errors', async () => {
    class InvalidCommand extends ArgumentBuilder<Data, Data> {
      command(): string {
        return 'invalid-command';
      }

      parse(data: Data): Data {
        return data;
      }
    }

    await expect(restic(new InvalidCommand())).rejects.toThrowError(
      new ResticCommandFailedError('unknown command "invalid-command" for "restic"'),
    );
  });

  it('parses stdout as jsonlines', async () => {
    class VersionCommand extends ArgumentBuilder<Data, Data> {
      command(): string {
        return 'version';
      }

      parse(data: Data): Data {
        return data;
      }
    }

    await expect(restic(new VersionCommand())).resolves.toEqual([
      expect.objectContaining({
        message_type: expect.any(String),
      }),
    ]);
  });

  it('handles errors on invalid json output', async () => {
    class VersionCommand extends ArgumentBuilder<Data, Data> {
      command(): string {
        return 'version';
      }

      parse(): Data {
        throw new Error('dummy error');
      }

      format(): 'jsonlines' | 'jsonlines-no-log' | 'json' | 'string' | 'binary' | 'none' {
        return 'json';
      }
    }

    await expect(restic(new VersionCommand())).rejects.toThrowError(new Error('dummy error'));
  });

  it('rejects when a jsonlines line fails validation', async () => {
    class VersionCommand extends ArgumentBuilder<Data, Data> {
      command(): string {
        return 'version';
      }

      parse(): Data {
        throw new Error('dummy error');
      }
    }

    await expect(restic(new VersionCommand())).rejects.toThrowError(new Error('dummy error'));
  });

  it('surfaces wrong password or no key found error', async () => {
    const dir = await createTempDir();
    await initRepository(join(dir, 'repository'));
    await expect(check().repository(join(dir, 'repository')).password('incorrect').run()).rejects.toThrowError(
      ResticWrongPasswordError,
    );
  });

  it('surfaces exclusive lock error', async () => {
    const dir = await createTempDir();
    const repository = join(dir, 'repository');
    await initRepository(repository);

    // block the keyAdd process from cleaning up lock until we need it cleaned up
    const fifo = join(dir, 'newPassword');
    await promisify(execFile)('mkfifo', [fifo]);
    const handle = await open(fifo, 'r+');

    const lockOperation = keyAdd().repository(repository).newPasswordFile(fifo).password('password');
    spawnRestic(lockOperation);

    try {
      await vitest.waitFor(
        async () => {
          const locks = await readdir(join(repository, 'locks'));
          expect(locks.length).toBeGreaterThan(0);
        },
        { timeout: 10_000 },
      );

      await expect(check().repository(repository).password('password').run()).rejects.toThrowError(
        ResticFailedToLockRepositoryError,
      );
    } finally {
      await handle.close();
    }
  });

  it('surfaces repository does not exist error instead of a json parse error', async () => {
    const dir = await createTempDir();

    const run = stats().repository(join(dir, 'missing-repository')).password('password').run();

    await expect(run).rejects.toThrowError(ResticRepositoryDoesNotExistError);
    await expect(run).rejects.toThrowError('repository does not exist');
  });

  it('surfaces wrong password error instead of a json parse error', async () => {
    const dir = await createTempDir();
    await initRepository(join(dir, 'repository'));

    await expect(stats().repository(join(dir, 'repository')).password('incorrect').run()).rejects.toThrowError(
      ResticWrongPasswordError,
    );
  });

  it('surfaces stderr of a failed command instead of a json parse error', async () => {
    const dir = await createTempDir();
    await initRepository(join(dir, 'repository'));

    const run = init().repository(join(dir, 'repository')).password('password').run();

    await expect(run).rejects.toThrowError(ResticCommandFailedError);
    await expect(run).rejects.toThrowError('config file already exists');
  });

  it('rejects with the abort reason instead of a json parse error', async () => {
    const dir = await createTempDir();

    const reason = new Error('pre-aborted');
    const ac = new AbortController();
    ac.abort(reason);

    await expect(stats().repository(join(dir, 'repository')).password('password').signal(ac.signal).run()).rejects.toBe(
      reason,
    );
  });

  it('surfaces the exit code error when a string command fails and parsing throws', async () => {
    class FragileStringCommand extends ArgumentBuilder<string, string> {
      command(): string {
        return 'stats';
      }

      parse(data: string): string {
        return JSON.parse(data);
      }

      format(): 'jsonlines' | 'jsonlines-no-log' | 'json' | 'string' | 'binary' | 'none' {
        return 'string';
      }
    }

    const dir = await createTempDir();

    await expect(
      restic(new FragileStringCommand().repository(join(dir, 'missing-repository')).password('password')),
    ).rejects.toThrowError(ResticRepositoryDoesNotExistError);
  });

  it('rejects with a parse error when restic succeeds with non-json output', async () => {
    class PlainVersionCommand extends ArgumentBuilder<Data, Data> {
      command(): string {
        return 'version';
      }

      parse(data: Data): Data {
        return data;
      }

      format(): 'jsonlines' | 'jsonlines-no-log' | 'json' | 'string' | 'binary' | 'none' {
        return 'json';
      }

      toArgs(): string[] {
        return [this.command()];
      }
    }

    await expect(restic(new PlainVersionCommand())).rejects.toThrowError(SyntaxError);
  });

  it('emits events', async () => {
    class VersionCommand extends ArgumentBuilder<Data, Data> {
      command(): string {
        return 'version';
      }

      parse(data: Data): Data {
        return data;
      }
    }

    const process = vitest.fn();
    const event = vitest.fn();
    const unregistered = vitest.fn();

    await restic(
      new VersionCommand()
        .once('process', process)
        .on('event', event)
        .on('event', unregistered)
        .off('event', unregistered),
    );

    expect(process).toBeCalled();
    expect(event).toBeCalled();
    expect(unregistered).toBeCalledTimes(0);
  });

  describe.skipIf(process.platform === 'win32')('graceful stop', () => {
    class FakeBackup extends ArgumentBuilder<Data, Data> {
      #bin: string;
      #timeout: number;

      constructor(bin: string, timeout: number) {
        super();
        this.#bin = bin;
        this.#timeout = timeout;
      }

      command(): string {
        return 'backup';
      }

      parse(data: Data): Data {
        return data;
      }

      get gracefulStopTimeout() {
        return this.#timeout;
      }

      toEnv(): Record<string, string> {
        return { ...super.toEnv(), PATH: `${this.#bin}:/usr/bin:/bin` };
      }
    }

    async function abortWhileRunning(builder: FakeBackup) {
      const ac = new AbortController();
      const reason = new Error('stopped');
      let child: ChildProcess | undefined;
      let abortedAt = 0;
      builder.signal(ac.signal).on('process', (process) => {
        child = process;
        setTimeout(() => {
          abortedAt = performance.now();
          ac.abort(reason);
        }, 50);
      });

      await expect(builder.run()).rejects.toBe(reason);
      return { child: child!, stoppedAfter: performance.now() - abortedAt };
    }

    it('closes stdin and waits for restic to exit', async () => {
      const { child } = await abortWhileRunning(new FakeBackup(await fakeRestic('cat > /dev/null\nexit 130'), 10_000));

      expect(child.exitCode).toBe(130);
      expect(child.signalCode).toBeNull();
    });

    it('kills restic once the timeout has passed', async () => {
      const { child, stoppedAfter } = await abortWhileRunning(new FakeBackup(await fakeRestic('exec sleep 30'), 300));

      expect(child.signalCode).toBe('SIGKILL');
      expect(stoppedAfter).toBeGreaterThanOrEqual(290);
    });

    class UnparsableBackup extends FakeBackup {
      parse(): Data {
        throw new Error('unexpected output');
      }
    }

    async function runUnparsable(builder: UnparsableBackup) {
      let child: ChildProcess | undefined;
      await expect(builder.on('process', (process) => (child = process)).run()).rejects.toThrowError(
        new Error('unexpected output'),
      );
      return child!;
    }

    it('stops restic and waits for it to exit when its output cannot be parsed', async () => {
      const child = await runUnparsable(
        new UnparsableBackup(await fakeRestic(`echo '{}'\ncat > /dev/null\nsleep 0.2\nexit 130`), 10_000),
      );

      expect(child.exitCode).toBe(130);
    });

    it('kills restic that ignores the stop when its output cannot be parsed', async () => {
      const child = await runUnparsable(new UnparsableBackup(await fakeRestic(`echo '{}'\nexec sleep 30`), 300));

      expect(child.signalCode).toBe('SIGKILL');
    });
  });
});
