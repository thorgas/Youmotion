import type { TextInputInstance } from 'react-native';

export function beginReflectionInputSession(
  input: Pick<TextInputInstance, 'blur' | 'focus'> | null,
) {
  input?.focus();
  return () => input?.blur();
}
