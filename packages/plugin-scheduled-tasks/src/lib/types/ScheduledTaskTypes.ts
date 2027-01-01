import type { Job, JobSchedulerJson, JobState, Queue, QueueOptions } from "bullmq";
import type { ScheduledTaskCustomJobOptions } from "../structures/ScheduledTask.js";

/**
 * Options for a scheduled task handler.
 */
export interface ScheduledTaskHandlerOptions {
  /**
   * The name of the BullMQ queue.
   * @default 'scheduled-tasks'
   */
  queue?: string;
  /**
   * The BullMQ queue options. The worker shares its `connection`, `prefix`, and the other options common to both.
   */
  bull: QueueOptions;
  /**
   * Whether this process runs the tasks. With `false` it only creates, lists and deletes them: it opens no BullMQ
   * worker, and leaves the schedules of the repeated tasks to the process that runs them.
   *
   * @remarks
   * For a process that cannot or must not run tasks while another one does, such as a Cloudflare Worker that serves the
   * interactions next to a Node.js process that holds the gateway.
   *
   * @default true
   */
  consume?: boolean;
  /**
   * Whether the app is ready to run the tasks that set the `waitForReady` task option: `true` or a promise
   * that resolves (to anything but `false`) means it is. A job waits for it before its task runs.
   *
   * @remarks
   * A function cannot be written in `stars.config`, so this is for `scheduledTasks()` and `ClientOptions.tasks`.
   *
   * @example
   * ```ts
   * scheduledTasks({ ready: () => container.gatewayClient.isClientReady() });
   * ```
   */
  ready?: () => boolean | PromiseLike<boolean | void>;
  /**
   * How long (in milliseconds) a job waits for {@link ScheduledTaskHandlerOptions.ready} before it is delayed.
   *
   * @remarks
   * The worker runs one job at a time, so a waiting job holds back the others for up to this long.
   *
   * @default 30_000
   */
  readyTimeout?: number;
  /**
   * How long (in milliseconds) a job that timed out waiting for the app is pushed back before it is picked up again.
   * @default 30_000
   */
  readyDelay?: number;
}

/**
 * What a worker gives the handler about the job it is running: needed to delay the job, absent when a task is run by
 * hand.
 */
export interface ScheduledTaskRunContext {
  /**
   * The BullMQ job being processed.
   */
  job?: Job;
  /**
   * The lock token of the job.
   */
  token?: string;
}

/**
 * The options the plugin factory and the module accept: {@link ScheduledTaskHandlerOptions}, all optional because
 * `ClientOptions.tasks` is merged over them.
 */
export interface ScheduledTasksPluginOptions extends Partial<ScheduledTaskHandlerOptions> {
  /**
   * If the pre-included scheduled task error listeners should be loaded.
   * @default true
   */
  loadErrorListeners?: boolean;
}

/**
 * Options for listing repeated scheduled tasks.
 */
export interface ScheduledTaskListRepeatedOptions {
  start?: number;
  end?: number;
  asc?: boolean;
}

/**
 * Options for listing scheduled tasks.
 */
export interface ScheduledTaskListOptions extends ScheduledTaskListRepeatedOptions {
  types: JobState[];
}

/**
 * A Bull queue client that can be used to schedule and manage scheduled tasks.
 */
export type BullClient = Queue<unknown>;

/**
 * The job schedulers `ScheduledTaskHandler#listRepeated` returns.
 */
export type ScheduledTaskListRepeatedReturnType = JobSchedulerJson<unknown>[];

/**
 * Options for a scheduled task.
 */
export type ScheduledTasksTaskOptions = {
  repeated: boolean;
} & (
  | {
      delay: number;
      interval?: never;
      pattern?: never;
      timezone?: never;
      customJobOptions?: ScheduledTaskCustomJobOptions;
    }
  | {
      delay?: never;
      interval: number;
      pattern?: never;
      timezone?: never;
      customJobOptions?: ScheduledTaskCustomJobOptions;
    }
  | {
      delay?: never;
      interval?: never;
      pattern: string;
      timezone: string;
      customJobOptions?: ScheduledTaskCustomJobOptions;
    }
);

/**
 * Represents a scheduled task that will be repeated at a specified interval.
 */
export interface ScheduledTaskCreateRepeatedTask {
  name: ScheduledTasksKeysNoPayload;
  options: ScheduledTasksTaskOptions;
}

/**
 * The registered tasks and their payload types. When registering new ones, it is recommended to use
 * [module augmentation](https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation) so
 * custom ones are registered.
 *
 * @remarks
 * - If the type is `never` or `undefined`, that means that there is no payload associated with that task.
 * - If the type is a union that contains `undefined`, then the payload will be optional.
 *
 * @example
 * ```typescript
 * declare module '@wolfstar/plugin-scheduled-tasks' {
 *   interface ScheduledTasks {
 *     // A task named `Mute` which requires no payload:
 *     Mute: never;
 *
 *     // A task named `Unmute` which requires a payload with a `userId` property:
 *     Unmute: {
 *       userId: string;
 *     };
 *
 *     // A task named `LogAction` which has an optional payload:
 *     LogAction: { moderatorId: string } | undefined;
 *   }
 * }
 * ```
 */
export interface ScheduledTasks {}

/**
 * The keys of {@link ScheduledTasks}.
 */
export type ScheduledTasksKeys = keyof ScheduledTasks;

/**
 * The keys of {@link ScheduledTasks} with an optional or no payload.
 */
export type ScheduledTasksKeysNoPayload = {
  [K in ScheduledTasksKeys]: ScheduledTasks[K] extends never
    ? K
    : undefined extends ScheduledTasks[K] // Check if the type is a union that contains `undefined`
      ? K
      : never;
}[ScheduledTasksKeys];

/**
 * The payload type of a {@link ScheduledTasks} entry.
 */
export type ScheduledTasksPayload<K extends ScheduledTasksKeys = ScheduledTasksKeys> =
  ScheduledTasksKeys extends never // Need to check `never` due to empty interfaces
    ? undefined
    : ScheduledTasks[K] extends never // If the value is `never`, then there is no payload
      ? undefined
      : ScheduledTasks[K];

/**
 * An entry in {@link ScheduledTasks} that has no payload.
 */
export interface ScheduledTasksResolvableNoPayload<
  K extends ScheduledTasksKeysNoPayload = ScheduledTasksKeysNoPayload,
> {
  name: K;
}

/**
 * An entry in {@link ScheduledTasks} with its associated payload.
 */
export interface ScheduledTasksResolvablePayload<
  K extends ScheduledTasksKeys = ScheduledTasksKeys,
> {
  name: K;
  payload: ScheduledTasksPayload<K>;
}

export type ScheduledTasksResolvable =
  | ScheduledTasksKeysNoPayload
  | ScheduledTasksResolvableNoPayload
  | ScheduledTasksResolvablePayload;

export type ScheduledTasksJob<T> =
  T extends ScheduledTasksResolvableNoPayload<infer R>
    ? Job<ScheduledTasksPayload<R>>
    : T extends ScheduledTasksResolvablePayload<infer R>
      ? Job<ScheduledTasksPayload<R>>
      : Job<undefined>;
