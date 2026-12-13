/** Ordered display data; these inputs never contain domain calculations. */
export interface ChartKey {
  id: string;
  label: string;
  color?: string;
}

export interface RadialDatum extends ChartKey {
  value: number;
  iconCount?: number;
}

export interface StackedSegment {
  id: string;
  value: number;
}

export interface StackedRow extends ChartKey {
  segments: readonly StackedSegment[];
}

export interface StackSelection {
  rowId: string;
  segmentId: string | null;
}
