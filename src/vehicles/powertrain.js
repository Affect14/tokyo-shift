// Each loop is cut on complete firing cycles. Reference speeds match the processed samples.
const rb26 = {
  code: 'RB26DETT',
  drive: 'Полный привод',
  layout: 'AWD',
  detail: 'Рядная шестёрка',
  layers: [
    ['./assets/engines/rb26-low.wav', 1500],
    ['./assets/engines/rb26-mid.wav', 3400],
    ['./assets/engines/rb26-high.wav', 7200],
    ['./assets/engines/rb26-bank.wav', 3000],
  ],
}

const rotary = {
  code: '13B-REW',
  drive: 'Задний привод',
  layout: 'RWD',
  detail: '2 ротора',
  layers: [
    ['./assets/engines/13b-low.wav', 1200],
    ['./assets/engines/13b-mid.wav', 2400],
    ['./assets/engines/13b-high.wav', 6000],
  ],
}

export const powertrain = (rx) => (rx ? rotary : rb26)
