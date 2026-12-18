declare const transaction: unique symbol
export interface TransactionContext {
  readonly [transaction]: true
}
