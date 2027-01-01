export type GroupedOptions<Option> = {
  group: string;
  options: readonly Option[];
};

export function isGroupedOptions<Option>(
  options: readonly Option[] | readonly GroupedOptions<Option>[]
): options is readonly GroupedOptions<Option>[] {
  const [firstOption] = options;

  if (!firstOption) {
    return false;
  }

  if (typeof firstOption !== 'object') {
    return false;
  }

  return 'group' in firstOption;
}
