import { Effect } from "effect"
import { succeed } from "effect/Effect"
import { NodeRuntime } from "@effect/platform-node"
import type { Effect as RootType } from "effect"
import type { Effect as SubpathType } from "effect/Effect"
import type { NodeRuntime as PlatformType } from "@effect/platform-node"
import RootEquals = require("effect")
import SubpathEquals = require("effect/Effect")
import PlatformEquals = require("@effect/platform-node")

export { Effect, succeed, NodeRuntime, RootEquals, SubpathEquals, PlatformEquals }
export type { RootType, SubpathType, PlatformType }
export * as Root from "effect"
export * as Subpath from "effect/Effect"
export * as Platform from "@effect/platform-node"
export { Effect as RootMember } from "effect"
export { succeed as SubpathMember } from "effect/Effect"
export { NodeRuntime as PlatformMember } from "@effect/platform-node"
export const root = () => import("effect")
export const subpath = () => import("effect/Effect")
export const platform = () => import("@effect/platform-node")
export type RootImport = import("effect").Effect.Effect<number>
export type SubpathImport = import("effect/Effect").Effect<number>
export type PlatformImport = typeof import("@effect/platform-node").NodeRuntime
