function mapKeyValueFromArray(arr1: string[], arr2: string[]) {
  if (!arr1.length || !Array.isArray(arr1)) return {};

  const pairs = arr1.reduce<Record<string, string>>((acc, key, index) => {
    const value = arr2[index];

    if (!key && !value) {
      return {};
    }

    acc[key] = value;
    return acc;
  }, {});

  return pairs;
};

export default mapKeyValueFromArray;
