import { beforeAll } from 'vitest'

// jsdom has the element, but no native dialog methods. Chrome covers Escape and focus return.
beforeAll(() => {
  const prototype = HTMLDialogElement.prototype
  if (typeof prototype.showModal === 'function') return
  prototype.showModal = function () {
    this.open = true
  }
  prototype.close = function () {
    this.open = false
  }
  return () => {
    Reflect.deleteProperty(prototype, 'showModal')
    Reflect.deleteProperty(prototype, 'close')
  }
})
