export { defineMutationTemplate, HookFile, type QueryHookVariant, resolveHookFile, resolveQueryHook } from './components/HookFile.tsx'
export { InfiniteQueryOptions } from './components/InfiniteQueryOptions.tsx'
export { MutationKey, mutationKeyTransformer } from './components/MutationKey.tsx'
export {
  createMutationResolver,
  createQueryResolver,
  hookFileName,
  hookFileVariants,
  type HookFileVariant,
  type MutationResolver,
  type QueryResolver,
  type QueryVariant,
} from './resolver.ts'
export { QueryKey, queryKeyTransformer } from './components/QueryKey.tsx'
export type {
  CallReturnTypeProps,
  HookResultProps,
  InfiniteConfig,
  KeyTransformer,
  KeyTransformerProps,
  KeyVariant,
  MutationConfig,
  PageParamFn,
  ParamsCasing,
  QueryConfig,
  Transformer,
} from './types.ts'
export {
  buildGroupedRequestParam,
  buildHookParams,
  buildResolvedRequestParams,
  resolveMutationRequestType,
  buildQueryKeyParams,
  buildQueryOptionsParams,
  buildCallResultBody,
  buildClientCall,
  buildResponseTypes,
  classifyOperation,
  definePageParam,
  getDefaultPageParamsWarning,
  hasQueryKeyParams,
  matchesInfinite,
  maybeRefOrGetter,
  maybeValueOrGetter,
  queryKeyGroupOrder,
  resolveHookVariants,
  resolveInfiniteConfig,
  resolveMutationConfig,
  resolvePageParamType,
  resolveQueryConfig,
} from './utils.ts'
