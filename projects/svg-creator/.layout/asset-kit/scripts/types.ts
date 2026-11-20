export type TokenNode = {
  $type: string;
  $value: unknown;
};

export type FlatTokens = Record<string, TokenNode>;

export type ThemeTokens = {
  id: string;
  name: string;
  default: boolean;
  color: Record<string, string>;
  dimension: Record<string, string>;
  opacity: Record<string, string>;
  font: Record<string, string>;
};

export type AssetComponentProps = {
  tokens: ThemeTokens;
  brand: string;
  [key: string]: unknown;
};
