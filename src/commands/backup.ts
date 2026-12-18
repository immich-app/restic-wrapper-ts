import * as z from 'zod';
import { InvalidGracefulStopTimeoutError, MissingFilesError } from '../errors';
import { baseArgs, commonGroupBy, RepositoryArgumentBuilder, type DynamicBuilder } from '../utils/args';

const maxTimerDelay = 2_147_483_647;

export const backupArgs = z.object({
  ...baseArgs.shape,
  ...commonGroupBy.shape,
  /**
   * Do not upload or write any data
   */
  dryRun: z.coerce.boolean().default(false),
  /**
   * Exclude by pattern(s)
   */
  exclude: z.string().array().default([]),
  /**
   * Exclude cache directories marked with CACHEDIR.TAG
   *
   * @see https://bford.info/cachedir/
   */
  excludeCaches: z.coerce.boolean().default(false),
  /**
   * Exclude online-only cloud files (such as OneDrive, iCloud Drive)
   *
   * Only available on Windows and macOS; restic rejects this flag on other platforms.
   */
  excludeCloudFiles: z.coerce.boolean().default(false),
  /**
   * Exclude by patterns provided in file(s)
   */
  excludeFile: z.string().array().default([]),
  /**
   * Given filename[:header], exclude contents of directories containing
   * filename (except fielname itself) if header of that file is as provided
   */
  excludeIfPresent: z.string().array().default([]),
  /**
   * Exclude files larger than given size
   *
   * Allowed suffixes: k/K, m/M, g/G, t/T
   */
  excludeLargerThan: z
    .string()
    .regex(/^\d+(?:\.\d+)?[kKmMgGtT]$/)
    .optional(),
  /**
   * Read files to backup from given file(s)
   */
  filesFrom: z.string().array().default([]),
  /**
   * Read files to backup from given file(s)
   */
  filesFromRaw: z.string().array().default([]),
  /**
   * Read files to backup from given file(s)
   */
  filesFromVerbatim: z.string().array().default([]),
  /**
   * Force re-reading source files/directories
   *
   * (overrides 'parent' flag)
   */
  force: z.coerce.boolean().default(false),
  /**
   * Set the hostname for the snapshot
   */
  host: z.string().optional(),
  /**
   * Same as .exclude(..) but ignores case
   */
  iexclude: z.coerce.string().array().default([]),
  /**
   * Same as .excludeFile(..) but ignores case
   */
  iexcludeFile: z.coerce.string().array().default([]),
  /**
   * Exclude items under one of a scope's paths that match one of its
   * case-insensitive globset patterns, which needs a restic build with
   * --iexclude-scoped-glob such as futo-org/restic
   */
  iexcludeScopedGlob: z.object({ paths: z.string().array(), patterns: z.string().array() }).array().default([]),
  /**
   * Ignore ctime changes when checking for modified files
   */
  ignoreCtime: z.coerce.boolean().default(false),
  /**
   * Ignore inode number and ctime changes when checking for modified files
   */
  ignoreInode: z.coerce.boolean().default(false),
  /**
   * Do not run scanner to estimate size of backup
   */
  noScan: z.coerce.boolean().default(false),
  /**
   * Do not cross filesystem boundaries
   */
  oneFileSystem: z.coerce.boolean().default(false),
  /**
   * Use this parent snapshot
   *
   * @default latest snapshot in .groupBy(..) not newer than .time(..)
   */
  parent: z.string().optional(),
  /**
   * Read n files concurrently
   *
   * @default 2
   */
  readConcurrency: z.number().optional(),
  /**
   * Skip snapshot creation if identical to parent snapshot
   */
  skipIfUnchanged: z.coerce.boolean().default(false),
  // stdin: unimplemented
  // stdin-filename: unimplemented
  // stdin-from-command: unimplemented
  /**
   * Add tags for new snapshot
   */
  tag: z.string().array().default([]),
  /**
   * Time of the backup
   *
   * @default now
   */
  time: z.date().optional(),
  /**
   * Inspect n directory entries concurrently, which needs a restic build with
   * --walk-concurrency such as futo-org/restic
   *
   * @default 1
   */
  walkConcurrency: z.number().optional(),
  /**
   * Store the atime for all files and directories
   */
  withAtime: z.coerce.boolean().default(false),
});

class BackupArgumentBuilder extends RepositoryArgumentBuilder<
  z.infer<typeof backupMessage>,
  z.infer<typeof backupSummaryMessage>
> {
  constructor() {
    super(backupArgs);
  }

  #files: string[] = [];

  /**
   * Add one or more files to backup
   */
  addFile(...files: string[]) {
    this.#files.push(...files);
    return this;
  }

  command(): string {
    return 'backup';
  }

  format(): 'jsonlines' | 'jsonlines-no-log' | 'json' | 'string' | 'binary' | 'none' {
    return 'jsonlines-no-log';
  }

  #gracefulStopTimeout: number | undefined;

  get gracefulStopTimeout() {
    return this.#gracefulStopTimeout;
  }

  /**
   * Stop restic gracefully when the signal aborts: restic stores the data it has read and the progress of the
   * backup, which the next backup continues from, and the run only settles once restic exited. restic is killed
   * if it is still running after `timeout` milliseconds; `false` kills it at once, as without a graceful stop. A
   * SIGINT or SIGTERM that restic receives from elsewhere stops it the same way.
   *
   * Needs a restic build with --graceful-stop and --stop-on-stdin-close such as futo-org/restic
   */
  gracefulStop(timeout: number | false = 120_000) {
    if (timeout !== false && !(Number.isFinite(timeout) && timeout >= 0 && timeout <= maxTimerDelay)) {
      throw new InvalidGracefulStopTimeoutError(timeout);
    }

    this.#gracefulStopTimeout = timeout === false ? undefined : timeout;
    return this;
  }

  toArgs(): string[] {
    const stop = this.#gracefulStopTimeout === undefined ? [] : ['--graceful-stop', '--stop-on-stdin-close'];
    return [...super.toArgs(), ...stop, ...this.#files];
  }

  parse(data: z.infer<typeof backupMessage>): z.infer<typeof backupMessage> {
    return backupMessage.parse(data);
  }

  setFilter(line: string): boolean {
    return isKnownBackupMessage(line);
  }

  validate(): void {
    super.validate();

    if (this.#files.length === 0) {
      throw new MissingFilesError();
    }
  }
}

/**
 * Create a new snapshot saving given files and arguments
 *
 * ```typescript
 * await backup()
 *   .repository(..)
 *   .password(..)
 *   .addFile('my.json')
 *   .addFile('path/to/folder')
 *   .run();
 * ```
 */
export function backup() {
  return new BackupArgumentBuilder() as DynamicBuilder<z.infer<typeof backupArgs>, BackupArgumentBuilder>;
}

const backupStatusMessage = z.object({
  message_type: z.literal('status'),

  seconds_elapsed: z.number().int().nonnegative().optional(),
  seconds_remaining: z.number().int().nonnegative().optional(),

  percent_done: z.number(),
  total_files: z.number().int().nonnegative().optional(),
  total_bytes: z.number().int().nonnegative().optional(),

  files_done: z.number().int().nonnegative().optional(),
  bytes_done: z.number().int().nonnegative().optional(),
  error_count: z.number().int().nonnegative().optional(),

  current_files: z.array(z.string()).optional(),
});

const backupVerboseStatusMessage = z.object({
  message_type: z.literal('verbose_status'),
  action: z.enum(['new', 'unchanged', 'modified', 'scan_finished']),
  item: z.string(),
  duration: z.number(),
  data_size: z.number().int().nonnegative(),
  data_size_in_repo: z.number().int().nonnegative(),
  metadata_size: z.number().int().nonnegative(),
  metadata_size_in_repo: z.number().int().nonnegative(),
  total_files: z.number().int().nonnegative(),
});

const backupSummaryMessage = z.object({
  message_type: z.literal('summary'),
  dry_run: z.coerce.boolean().default(false),
  files_new: z.number().int().nonnegative(),
  files_changed: z.number().int().nonnegative(),
  files_unmodified: z.number().int().nonnegative(),
  dirs_new: z.number().int().nonnegative(),
  dirs_changed: z.number().int().nonnegative(),
  dirs_unmodified: z.number().int().nonnegative(),
  data_blobs: z.number().int(),
  tree_blobs: z.number().int(),
  data_added: z.number().int().nonnegative(),
  data_added_packed: z.number().int().nonnegative(),
  total_files_processed: z.number().int().nonnegative(),
  total_bytes_processed: z.number().int().nonnegative(),
  backup_start: z.coerce.date(),
  backup_end: z.coerce.date(),
  total_duration: z.number(),
  snapshot_id: z.string().optional(),
});

const backupExcludedItemMessage = z.object({
  message_type: z.literal('excluded_item'),
  item: z.string(),
});

const backupMessage = z.union([
  backupStatusMessage,
  backupVerboseStatusMessage,
  backupSummaryMessage,
  backupExcludedItemMessage,
]);
export type BackupMessage = z.infer<typeof backupMessage>;

const backupMessageTypes = new Set<unknown>(backupMessage.options.map((option) => option.shape.message_type.value));
const verboseStatusActions = new Set<unknown>(backupVerboseStatusMessage.shape.action.options);

/**
 * Newer restic releases add message types and verbose actions, which must not fail a running backup
 */
function isKnownBackupMessage(line: string): boolean {
  let message: unknown;
  try {
    message = JSON.parse(line);
  } catch {
    return true;
  }

  if (typeof message !== 'object' || message === null || !('message_type' in message)) {
    return true;
  }

  if (!backupMessageTypes.has(message.message_type)) {
    return false;
  }

  return (
    message.message_type !== 'verbose_status' || !('action' in message) || verboseStatusActions.has(message.action)
  );
}
