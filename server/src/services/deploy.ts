import { trusted } from "mongoose";

import { config } from "../config.ts";
import { DeployState } from "../models/deploy-state.ts";

// Rebuilds the prerendered site through the Vercel deploy hook, debounced:
// each public change pushes the rebuild back, so a burst of saves costs one
// build. The due time lives in MongoDB; the timer is only in memory.

const ID = "site";
let timer: NodeJS.Timeout | undefined;

export const deployConfigured = () => Boolean(config.deployHookUrl);

function schedule(ms: number) {
  clearTimeout(timer);
  timer = setTimeout(() => void fire(), Math.max(0, ms));
}

/** Call after a change that affects public pages. */
export async function requestDeploy() {
  if (!deployConfigured()) return null;
  const dueAt = new Date(Date.now() + config.deployDebounceSeconds * 1000);
  // A new attempt is scheduled, so an earlier failure is no longer the news.
  await DeployState.updateOne(
    { _id: ID },
    { $set: { pending: true, dueAt }, $unset: { lastError: 1 } },
    { upsert: true },
  );
  schedule(dueAt.getTime() - Date.now());
  return dueAt;
}

async function fire() {
  const startedAt = new Date();
  try {
    const res = await fetch(config.deployHookUrl, {
      method: "POST",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Deploy hook answered ${res.status}`);
    // A change that arrived while the hook was being called moved dueAt
    // past startedAt; leave that rebuild pending.
    await DeployState.updateOne(
      { _id: ID, dueAt: trusted({ $lte: startedAt }) },
      { $set: { pending: false }, $unset: { dueAt: 1 } },
    );
    await DeployState.updateOne(
      { _id: ID },
      { $set: { lastTriggeredAt: startedAt }, $unset: { lastError: 1 } },
    );
    console.info("Site rebuild triggered");
  } catch (err) {
    // Stays pending: the admin sees the error and can retry.
    const message = err instanceof Error ? err.message : String(err);
    await DeployState.updateOne(
      { _id: ID },
      { $set: { lastError: message } },
      { upsert: true },
    ).catch(() => {});
    console.warn("Site rebuild failed:", message);
  }
}

/** On startup: re-arm a rebuild that was due when the API last stopped. */
export async function resumePendingDeploy() {
  if (!deployConfigured()) return;
  const state = await DeployState.findById(ID).lean();
  if (state?.pending) {
    schedule((state.dueAt?.getTime() ?? 0) - Date.now());
  }
}

/** Trigger now (the admin's "Rebuild site now"). */
export async function deployNow() {
  if (!deployConfigured()) return;
  clearTimeout(timer);
  await DeployState.updateOne(
    { _id: ID },
    { $set: { pending: true, dueAt: new Date() } },
    { upsert: true },
  );
  await fire();
}

export async function deployStatus() {
  const state = deployConfigured()
    ? await DeployState.findById(ID).lean()
    : null;
  return {
    configured: deployConfigured(),
    pending: state?.pending ?? false,
    dueAt: state?.dueAt ?? null,
    lastTriggeredAt: state?.lastTriggeredAt ?? null,
    lastError: state?.lastError ?? null,
  };
}
