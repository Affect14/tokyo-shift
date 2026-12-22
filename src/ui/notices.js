import { timing } from '../core/timing.js'

const message = {
  notice: '',
  expiry: 0,
}
function announce(msg, time = 1) {
  message.notice = msg
  message.expiry = timing.uiTime + time
}

export { announce, message }
