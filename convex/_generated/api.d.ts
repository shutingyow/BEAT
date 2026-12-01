/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as aseanProxy from "../aseanProxy.js";
import type * as audit from "../audit.js";
import type * as crons from "../crons.js";
import type * as dashboardLinks from "../dashboardLinks.js";
import type * as exportWarehouse from "../exportWarehouse.js";
import type * as lib_provenance from "../lib/provenance.js";
import type * as metrics from "../metrics.js";
import type * as personalBankingMetrics from "../personalBankingMetrics.js";
import type * as seed_aseanProxy from "../seed/aseanProxy.js";
import type * as seed_aseanStubs from "../seed/aseanStubs.js";
import type * as seed_privateBankingStubs from "../seed/privateBankingStubs.js";
import type * as seed_personalBankingMalaysia from "../seed/personalBankingMalaysia.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  aseanProxy: typeof aseanProxy;
  audit: typeof audit;
  crons: typeof crons;
  dashboardLinks: typeof dashboardLinks;
  exportWarehouse: typeof exportWarehouse;
  "lib/provenance": typeof lib_provenance;
  metrics: typeof metrics;
  personalBankingMetrics: typeof personalBankingMetrics;
  "seed/aseanProxy": typeof seed_aseanProxy;
  "seed/aseanStubs": typeof seed_aseanStubs;
  "seed/privateBankingStubs": typeof seed_privateBankingStubs;
  "seed/personalBankingMalaysia": typeof seed_personalBankingMalaysia;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
