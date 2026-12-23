// Each loop is cut on complete firing cycles. Reference speeds match the processed samples.
const rb26 = {
  code: 'RB26DETT',
  drive: 'Полный привод',
  layout: 'AWD',
  detail: 'Рядная шестёрка',
  layers: [
    ['./assets/engines/rb26-idle.wav', 900],
    ['./assets/engines/rb26-low.wav', 1800],
    ['./assets/engines/rb26-mid.wav', 3200],
    ['./assets/engines/rb26-pull.wav', 4500],
    ['./assets/engines/rb26-high.wav', 6000],
    ['./assets/engines/rb26-red.wav', 8000],
  ],
  cabin: ['./assets/engines/rb26-bank.wav', 5760],
  coast: [
    ['./assets/engines/rb26-coast-low.wav', 2000],
    ['./assets/engines/rb26-coast-mid.wav', 3600],
    ['./assets/engines/rb26-coast-high.wav', 6000],
  ],
  effects: {
    vent: './assets/engines/rb26-vent.wav',
    shift: './assets/engines/rb26-shift.wav',
    pop: './assets/engines/rb26-pop.wav',
    crackle: './assets/engines/rb26-crackle.wav',
    rev: './assets/engines/rb26-rev.wav',
  },
  response: {
    shiftGain: 0.57,
    ventGain: 0.46,
    popGain: 0.4,
    crackleGain: 0.34,
    spool: 0.32,
    cut: 0.145,
  },
}

const rotary = {
  code: '13B-REW',
  drive: 'Задний привод',
  layout: 'RWD',
  detail: '2 ротора',
  layers: [
    ['./assets/engines/13b-idle.wav', 900],
    ['./assets/engines/13b-low.wav', 1500],
    ['./assets/engines/13b-mid.wav', 2880],
    ['./assets/engines/13b-pull.wav', 4500],
    ['./assets/engines/13b-high.wav', 6000],
    ['./assets/engines/13b-red.wav', 8000],
  ],
  coast: [
    ['./assets/engines/13b-coast-low.wav', 1800],
    ['./assets/engines/13b-coast-mid.wav', 3600],
    ['./assets/engines/13b-coast-high.wav', 6000],
  ],
  effects: {
    vent: './assets/engines/13b-vent.wav',
    shift: './assets/engines/13b-shift.wav',
    pop: './assets/engines/13b-pop.wav',
    crackle: './assets/engines/13b-crackle.wav',
    rev: './assets/engines/13b-rev.wav',
  },
  response: {
    shiftGain: 0.52,
    ventGain: 0.43,
    popGain: 0.51,
    crackleGain: 0.39,
    spool: 0.235,
    cut: 0.115,
  },
}

export const powertrain = (rx) => (rx ? rotary : rb26)
