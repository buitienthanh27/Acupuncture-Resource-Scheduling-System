declare const snapshot: unique symbol
export interface ReadSnapshotContext {
  readonly [snapshot]: true
}

export interface ReadSnapshotRunner {
  run<T>(read: (context: ReadSnapshotContext) => Promise<T>): Promise<T>
}
