<div align="center">

<h1><a href="https://wolfstar.rocks"><img src="https://cdn.wolfstar.rocks/logos/plugins/plugin-scheduled-tasks.svg" width="40" height="40" alt="WolfStar" align="top"></a> @wolfstar/plugin-scheduled-tasks</h1>

**Schedule one-off and repeated tasks, backed by BullMQ.**

[![version](https://npmx.dev/api/registry/badge/version/@wolfstar/plugin-scheduled-tasks)](https://npmx.dev/package/@wolfstar/plugin-scheduled-tasks)
[![downloads](https://npmx.dev/api/registry/badge/downloads/@wolfstar/plugin-scheduled-tasks)](https://npmx.dev/package/@wolfstar/plugin-scheduled-tasks)
[![license](https://img.shields.io/github/license/wolfstar-project/plugins?style=flat-square&color=informational)](https://github.com/wolfstar-project/plugins/blob/main/LICENSE)

</div>

## Description

A plugin for [`@wolfstar/http-framework`](https://www.npmjs.com/package/@wolfstar/http-framework)
that runs tasks later or on a schedule: unmuting a member in an hour, sending a report every
morning. It is the counterpart of
[`@sapphire/plugin-scheduled-tasks`](https://www.npmjs.com/package/@sapphire/plugin-scheduled-tasks).
Tasks are pieces, and their jobs are stored in Redis by [BullMQ](https://docs.bullmq.io/), so they
survive a restart and are shared by every process of the bot.

It requires `@wolfstar/http-framework` 6.1.0 or later and a Redis server.

## Build tools

`tsdown` ✅, `vite` ✅, Nitro (`vite-nitro`, `node-server` preset) ✅. Nitro needs `@wolfstar/http-framework` 7.3 or later.

## Installation

```bash
pnpm add @wolfstar/plugin-scheduled-tasks @wolfstar/kit
```

## Usage

### Registering the plugin

With the `stars` CLI, list the package in `modules` and write its options under the `scheduledTasks`
key (needs `@wolfstar/kit` 0.2 or later):

```ts
// stars.config.ts
import { defineConfig } from "@wolfstar/http-framework/config";
import type {} from "@wolfstar/plugin-scheduled-tasks"; // types the `scheduledTasks` key in `defineConfig`

export default defineConfig({
  modules: ["@wolfstar/plugin-scheduled-tasks"],
  scheduledTasks: { queue: "tasks", bull: { connection: { host: "localhost", port: 6379 } } },
});
```

The `[specifier, options]` tuple still works:
`modules: [["@wolfstar/plugin-scheduled-tasks", { queue: "tasks" }]]`. Its options are merged over the
`scheduledTasks` key, so they win.

Options written in `stars.config` end up in the built entry, so they have to be JSON-serialisable.

Without the CLI, or to pass an `ioredis` instance, give the plugin to the client:

```ts
import { Client } from "@wolfstar/http-framework";
import { scheduledTasks } from "@wolfstar/plugin-scheduled-tasks";

const client = new Client({
  plugins: [scheduledTasks({ bull: { connection: { host: "localhost", port: 6379 } } })],
});
```

`ClientOptions.tasks` is merged over the plugin's options, so the connection can also be set there:

```ts
const client = new Client({
  plugins: [scheduledTasks()],
  tasks: {
    bull: { connection: new Redis(process.env.REDIS_URL!, { maxRetriesPerRequest: null }) },
  },
});
```

Use one of the two ways, not both.

| Option               | Default             | Description                                                                        |
| -------------------- | ------------------- | ---------------------------------------------------------------------------------- |
| `bull`               |                     | BullMQ's `QueueOptions`. `bull.connection` is required and is also the worker's.   |
| `queue`              | `"scheduled-tasks"` | The name of the BullMQ queue.                                                      |
| `consume`            | `true`              | Whether this process runs the tasks, or only creates them. See below.              |
| `loadErrorListeners` | `true`              | Load the listeners that log task and connection errors through `container.logger`. |
| `ready`              |                     | Tells whether the app is ready, for tasks that wait for it. See below.             |
| `readyTimeout`       | `30000`             | How long a job waits for `ready`, in milliseconds.                                 |
| `readyDelay`         | `30000`             | How long a job that timed out is pushed back, in milliseconds.                     |

### Writing a task

A task is a piece of the `scheduled-tasks` store, in the `scheduled-tasks` directory:

```ts
// src/scheduled-tasks/unmute.ts
import { ScheduledTask } from "@wolfstar/plugin-scheduled-tasks";

export class UnmuteTask extends ScheduledTask<"unmute"> {
  public override async run(payload: { guildId: string; userId: string }) {
    // ...
  }
}

declare module "@wolfstar/plugin-scheduled-tasks" {
  interface ScheduledTasks {
    unmute: { guildId: string; userId: string };
  }
}
```

The `ScheduledTasks` interface types the payload everywhere: `never` for a task without one, a union
with `undefined` for an optional one.

### Scheduling a task

```ts
import { container } from "@wolfstar/http-framework";

// In one hour
await container.tasks.create({ name: "unmute", payload: { guildId, userId } }, 3_600_000);
```

`create` returns the BullMQ job. `container.tasks.get(id)`, `list()` and `delete(id)` read and
remove jobs, and `container.tasks.client` is the BullMQ `Queue` itself.

### Repeated tasks

A task with an `interval` (milliseconds) or a cron `pattern` is scheduled when the client starts
listening:

```ts
import { ScheduledTask } from "@wolfstar/plugin-scheduled-tasks";

export class ReportTask extends ScheduledTask<"report"> {
  public constructor(context: ScheduledTask.LoaderContext) {
    super(context, { pattern: "0 8 * * *", timezone: "Europe/Rome" });
  }

  public override run() {
    // every day at 08:00
  }
}

declare module "@wolfstar/plugin-scheduled-tasks" {
  interface ScheduledTasks {
    report: never;
  }
}
```

A repeated task is a BullMQ [job scheduler](https://docs.bullmq.io/guide/job-schedulers) named after
the task. Changing the `pattern` or `interval` in the code replaces its schedule on the next start.
Deleting the piece does not delete the scheduler from Redis: remove it with
`container.tasks.deleteRepeated("report")`, and list the existing ones with
`container.tasks.listRepeated()`.

### Waiting for the app to be ready

A job that was due while the bot was down is taken as soon as the worker starts, which can be before
the app has what the task needs (the gateway cache, for instance). Tell the plugin when the app is
ready, and mark the tasks that need it:

```ts
const client = new Client({
  plugins: [
    scheduledTasks({
      // `true`, or a promise that resolves (to anything but `false`), means ready.
      ready: () => container.gatewayClient.isClientReady(),
      readyTimeout: 30_000,
      readyDelay: 30_000,
    }),
  ],
});
```

```ts
export class PostStatsTask extends ScheduledTask<"poststats"> {
  public constructor(context: ScheduledTask.LoaderContext) {
    super(context, { pattern: "*/10 * * * *", waitForReady: true });
  }
}
```

Before a `waitForReady` task runs, the job waits up to `readyTimeout` for `ready` (a `ready` that
returns `false` is asked again every 250 ms). If the app is still not ready, the job is moved back
to `delayed` for `readyDelay` and the client emits `scheduledTaskNotReady`: it costs no attempt and
is not a `scheduledTaskError`. Tasks without `waitForReady` never wait, and the option does nothing
without `ready`. To wait by hand, `await container.tasks.waitForReady()`, which resolves to whether
the app is ready.

`ready` is a function, so it cannot be written in `stars.config`: use `scheduledTasks()` or
`ClientOptions.tasks`. The worker runs one job at a time, so a job that is waiting holds back the
other tasks for up to `readyTimeout`. Lower it if that matters.

### Creating tasks without running them

With `consume: false` a process creates, lists and deletes tasks but never runs one, and it leaves
the schedules of the repeated tasks alone. Another process with the same queue and `prefix` has to
run them. This suits a bot that serves its interactions from one process and holds the gateway in
another, for example a Cloudflare Worker next to a Node.js process:

```ts
scheduledTasks({ bull: { connection }, consume: false });
```

### Events

The client emits `scheduledTaskRun`, `scheduledTaskSuccess`, `scheduledTaskError`,
`scheduledTaskFinished` and `scheduledTaskNotFound` around every run, `scheduledTaskNotReady` when a
task that waits for the app is delayed (no listener is installed, so log it if you want it), and
`scheduledTaskStrategyConnectError`, `scheduledTaskStrategyClientError` and
`scheduledTaskStrategyWorkerError` for Redis and BullMQ failures. Their names are in
`ScheduledTaskEvents`.

A task that throws fails its job, which BullMQ retries according to the job's `attempts` (set them
with `customJobOptions`).

### Shutting down

```ts
await container.tasks.close();
```

closes the queue and waits for the worker to finish the task it is running.

## Differences from `@sapphire/plugin-scheduled-tasks`

- It runs on BullMQ 6, where repeated tasks are job schedulers: `listRepeated()` returns
  `JobSchedulerJson[]`, and `deleteRepeated(name)` is added.
- The worker starts once the pieces are loaded rather than when the handler is constructed, so a job
  is never taken before its task exists.
- `ClientOptions.tasks` is optional, since the options can be given to the plugin.
