/**
 * The year that stands for ES5 and older versions.
 */
export const ES5_YEAR = 2009;

/**
 * The first ECMAScript version that the mapping covers. Sub-libs and syntax of
 * older versions are assumed to be supported everywhere.
 */
export const ES_MAPPING_FLOOR = 2022;

/**
 * The features of each TypeScript ECMAScript sub-lib, as browser-compat-data
 * keys. A sub-lib is available where all of its features are.
 */
export const LIB_FEATURES: Readonly<Partial<Record<string, readonly string[]>>> = {
  'es2022.array': ['javascript.builtins.Array.at', 'javascript.builtins.TypedArray.at'],
  'es2022.error': ['javascript.builtins.Error.cause', 'javascript.builtins.Error.Error.options_cause_parameter'],
  'es2022.intl': [
    'javascript.builtins.Intl.Segmenter',
    'javascript.builtins.Intl.Segmenter.segment',
    'javascript.builtins.Intl.Segments.containing',
    'javascript.builtins.Intl.supportedValuesOf',
  ],
  'es2022.object': ['javascript.builtins.Object.hasOwn'],
  'es2022.regexp': ['javascript.builtins.RegExp.hasIndices'],
  'es2022.string': ['javascript.builtins.String.at'],
  'es2023.array': [
    'javascript.builtins.Array.findLast',
    'javascript.builtins.Array.findLastIndex',
    'javascript.builtins.Array.toReversed',
    'javascript.builtins.Array.toSorted',
    'javascript.builtins.Array.toSpliced',
    'javascript.builtins.Array.with',
    'javascript.builtins.TypedArray.findLast',
    'javascript.builtins.TypedArray.findLastIndex',
    'javascript.builtins.TypedArray.toReversed',
    'javascript.builtins.TypedArray.toSorted',
    'javascript.builtins.TypedArray.with',
  ],
  'es2023.collection': [
    'javascript.builtins.WeakMap.symbol_as_keys',
    'javascript.builtins.WeakSet.symbol_as_keys',
    'javascript.builtins.WeakRef.WeakRef.symbol_as_target',
    'javascript.builtins.FinalizationRegistry.register.symbol_as_target',
  ],
  'es2023.intl': [
    'javascript.builtins.Intl.NumberFormat.formatRange',
    'javascript.builtins.Intl.NumberFormat.formatRangeToParts',
    'javascript.builtins.Intl.NumberFormat.NumberFormat.options_parameter.options_roundingIncrement_parameter',
    'javascript.builtins.Intl.NumberFormat.NumberFormat.options_parameter.options_roundingMode_parameter',
    'javascript.builtins.Intl.NumberFormat.NumberFormat.options_parameter.options_roundingPriority_parameter',
    'javascript.builtins.Intl.NumberFormat.NumberFormat.options_parameter.options_trailingZeroDisplay_parameter',
    'javascript.builtins.Intl.NumberFormat.format.number_parameter-string_decimal',
  ],
  'es2024.arraybuffer': [
    'javascript.builtins.ArrayBuffer.ArrayBuffer.maxByteLength_option',
    'javascript.builtins.ArrayBuffer.maxByteLength',
    'javascript.builtins.ArrayBuffer.resizable',
    'javascript.builtins.ArrayBuffer.resize',
    'javascript.builtins.ArrayBuffer.detached',
    'javascript.builtins.ArrayBuffer.transfer',
    'javascript.builtins.ArrayBuffer.transferToFixedLength',
  ],
  'es2024.collection': ['javascript.builtins.Map.groupBy'],
  'es2024.object': ['javascript.builtins.Object.groupBy'],
  'es2024.promise': ['javascript.builtins.Promise.withResolvers'],
  'es2024.regexp': ['javascript.builtins.RegExp.unicodeSets'],
  'es2024.sharedmemory': [
    'javascript.builtins.Atomics.waitAsync',
    'javascript.builtins.SharedArrayBuffer.SharedArrayBuffer.maxByteLength_option',
    'javascript.builtins.SharedArrayBuffer.grow',
    'javascript.builtins.SharedArrayBuffer.growable',
    'javascript.builtins.SharedArrayBuffer.maxByteLength',
  ],
  'es2024.string': ['javascript.builtins.String.isWellFormed', 'javascript.builtins.String.toWellFormed'],
  'es2025.collection': [
    'javascript.builtins.Set.difference',
    'javascript.builtins.Set.intersection',
    'javascript.builtins.Set.isDisjointFrom',
    'javascript.builtins.Set.isSubsetOf',
    'javascript.builtins.Set.isSupersetOf',
    'javascript.builtins.Set.symmetricDifference',
    'javascript.builtins.Set.union',
  ],
  'es2025.float16': [
    'javascript.builtins.Float16Array',
    'javascript.builtins.Math.f16round',
    'javascript.builtins.DataView.getFloat16',
    'javascript.builtins.DataView.setFloat16',
  ],
  'es2025.intl': [
    'javascript.builtins.Intl.DurationFormat',
    'javascript.builtins.Intl.DurationFormat.format',
    'javascript.builtins.Intl.DurationFormat.formatToParts',
    'javascript.builtins.Intl.DurationFormat.resolvedOptions',
  ],
  'es2025.iterator': [
    'javascript.builtins.Iterator.Iterator',
    'javascript.builtins.Iterator.drop',
    'javascript.builtins.Iterator.every',
    'javascript.builtins.Iterator.filter',
    'javascript.builtins.Iterator.find',
    'javascript.builtins.Iterator.flatMap',
    'javascript.builtins.Iterator.forEach',
    'javascript.builtins.Iterator.from',
    'javascript.builtins.Iterator.map',
    'javascript.builtins.Iterator.reduce',
    'javascript.builtins.Iterator.some',
    'javascript.builtins.Iterator.take',
    'javascript.builtins.Iterator.toArray',
  ],
  'es2025.promise': ['javascript.builtins.Promise.try'],
  'es2025.regexp': ['javascript.builtins.RegExp.escape'],
};

/**
 * The syntax features that TypeScript transpiles or rejects below a `target`,
 * per ECMAScript version, as browser-compat-data keys. A version without such
 * syntax has an empty list. A `target` is possible where the syntax of all
 * versions up to it is supported.
 */
export const SYNTAX_FEATURES: Readonly<Partial<Record<number, readonly string[]>>> = {
  2022: [
    'javascript.classes.private_class_fields',
    'javascript.classes.private_class_fields_in',
    'javascript.classes.private_class_methods',
    'javascript.classes.public_class_fields',
    'javascript.classes.static.initialization_blocks',
    // The `d` flag of regular expressions.
    'javascript.builtins.RegExp.hasIndices',
  ],
  2023: [],
  // The `v` flag of regular expressions.
  2024: ['javascript.builtins.RegExp.unicodeSets'],
  2025: [
    'javascript.regular_expressions.modifier',
    'javascript.regular_expressions.named_capturing_group.duplicate_named_capturing_groups',
  ],
};

/**
 * The features of standard JSON modules, as browser-compat-data keys.
 * `resolveJsonModule` is possible where all of them are supported.
 */
export const JSON_MODULES_FEATURES: readonly string[] = ['javascript.statements.import.import_attributes.type_json'];
