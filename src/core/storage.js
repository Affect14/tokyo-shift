const read = (k, f) => {
    try {
      return JSON.parse(localStorage.getItem('tsR32' + k)) ?? f
    } catch {
      return f
    }
  },
  write = (k, v) => {
    try {
      localStorage.setItem('tsR32' + k, JSON.stringify(v))
    } catch {}
  }

export { read, write }
