
import { BlockCategory, Block, ProjectTemplate, Asset } from './types';

export const CATEGORY_COLORS: Record<BlockCategory, string> = {
  motion: 'bg-blue-600',
  looks: 'bg-purple-600',
  sound: 'bg-pink-600',
  control: 'bg-orange-600',
  data: 'bg-amber-600',
  event: 'bg-emerald-600',
  ai: 'bg-indigo-700'
};

export const CATEGORY_LABELS: Record<BlockCategory, string> = {
  motion: 'Движение',
  looks: 'Внешность',
  sound: 'Звук',
  control: 'Управление',
  data: 'Данные',
  event: 'События',
  ai: 'ИИ (Gemini)'
};

export const BLOCK_TEMPLATES: Partial<Record<BlockCategory, Partial<Block>[]>> = {
  event: [
    { type: 'WHEN_STARTED', label: 'При запуске', category: 'event' },
    { type: 'WHEN_TAPPED', label: 'При нажатии', category: 'event' }
  ],
  motion: [
    { type: 'MOVE_STEPS', label: 'Идти [steps] шагов', category: 'motion', params: { steps: 10 } },
    { type: 'GOTO_XY', label: 'Перейти в x: [x] y: [y]', category: 'motion', params: { x: 0, y: 0 } },
    { type: 'TURN_RIGHT', label: 'Повернуть на [degrees]°', category: 'motion', params: { degrees: 15 } },
    { type: 'BOUNCE_ON_EDGE', label: 'Если на краю, оттолкнуться', category: 'motion', params: {} }
  ],
  looks: [
    { type: 'SAY_FOR', label: 'Сказать [text] на [secs] сек', category: 'looks', params: { text: 'Привет!', secs: 2 } },
    { type: 'SET_SIZE', label: 'Установить размер [percent]%', category: 'looks', params: { percent: 100 } },
    { type: 'SHOW', label: 'Показать', category: 'looks' },
    { type: 'HIDE', label: 'Скрыть', category: 'looks' },
    { type: 'CHANGE_OPACITY', label: 'Прозрачность [value]', category: 'looks', params: { value: 50 } }
  ],
  sound: [
    { type: 'PLAY_SOUND', label: 'Играть звук [name]', category: 'sound', params: { name: 'поп' } },
    { type: 'SET_VOLUME', label: 'Громкость [volume]%', category: 'sound', params: { volume: 100 } },
    { type: 'STOP_ALL_SOUNDS', label: 'Остановить все звуки', category: 'sound', params: {} }
  ],
  control: [
    { type: 'WAIT', label: 'Ждать [secs] сек', category: 'control', params: { secs: 1 } },
    { type: 'REPEAT', label: 'Повторить [times] раз', category: 'control', params: { times: 10 } },
    { type: 'FOREVER', label: 'Повторять всегда', category: 'control', params: {} }
  ],
  data: [
    { type: 'SET_VAR', label: 'Задать [varName] значение [value]', category: 'data', params: { varName: 'счет', value: 0 } },
    { type: 'CHANGE_VAR', label: 'Изменить [varName] на [value]', category: 'data', params: { varName: 'счет', value: 1 } }
  ],
  ai: [
    { type: 'AI_DESCRIBE', label: 'ИИ: Описать сцену', category: 'ai' },
    { type: 'AI_EMOTE', label: 'ИИ: Изменить эмоцию на [mood]', category: 'ai', params: { mood: 'радость' } }
  ]
};

const LOGO_SVG_URL = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiMzYjgyZjYiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cG9seWdvbiBwb2ludHM9IjEzIDIgMyAxNCAxMiAxNCAxMSAyMiAyMSAxMCAxMiAxMCAxMyAyIi8+PC9zdmc+";

export const MOCK_TEMPLATES: ProjectTemplate[] = [
  {
    id: 't-star-travel',
    name: 'Звездный полёт',
    description: 'Космический корабль летит сквозь звезды, вращаясь.',
    author: 'HyperTeam',
    isFeatured: true,
    variables: {},
    sprites: [
      {
        id: 's-ship',
        name: 'Ракета',
        x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, visible: true,
        image: LOGO_SVG_URL,
        scripts: [
          {
            id: 'b-1', type: 'WHEN_STARTED', label: 'При запуске', category: 'event', params: {},
            next: {
              id: 'b-2', type: 'FOREVER', label: 'Повторять всегда', category: 'control', params: {},
              next: {
                id: 'b-3', type: 'MOVE_STEPS', label: 'Идти [steps] шагов', category: 'motion', params: { steps: 5 },
                next: {
                  id: 'b-4', type: 'TURN_RIGHT', label: 'Повернуть на [degrees]°', category: 'motion', params: { degrees: 2 },
                  next: {
                    id: 'b-5', type: 'BOUNCE_ON_EDGE', label: 'Если на краю, оттолкнуться', category: 'motion', params: {}
                  }
                }
              }
            }
          }
        ]
      }
    ]
  },
  {
    id: 't-disco',
    name: 'Диско-Кот',
    description: 'Персонаж меняет размер и издает звуки в такт диско.',
    author: 'MusicDev',
    isFeatured: true,
    variables: {},
    sprites: [
      {
        id: 's-disco',
        name: 'Танцор',
        x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, visible: true,
        image: 'https://picsum.photos/200/200?random=44',
        scripts: [
          {
            id: 'd-1', type: 'WHEN_STARTED', label: 'При запуске', category: 'event', params: {},
            next: {
              id: 'd-2', type: 'FOREVER', label: 'Повторять всегда', category: 'control', params: {},
              next: {
                id: 'd-3', type: 'SET_SIZE', label: 'Установить размер [percent]%', category: 'looks', params: { percent: 120 },
                next: {
                  id: 'd-4', type: 'PLAY_SOUND', label: 'Играть звук [name]', category: 'sound', params: { name: 'бит' },
                  next: {
                    id: 'd-5', type: 'WAIT', label: 'Ждать [secs] сек', category: 'control', params: { secs: 0.5 },
                    next: {
                      id: 'd-6', type: 'SET_SIZE', label: 'Установить размер [percent]%', category: 'looks', params: { percent: 80 },
                      next: { id: 'd-7', type: 'WAIT', label: 'Ждать [secs] сек', category: 'control', params: { secs: 0.5 } }
                    }
                  }
                }
              }
            }
          }
        ]
      }
    ]
  }
];

export const MOCK_ASSETS: Asset[] = [
  { id: 'a-1', name: 'Космонавт', type: 'image', category: 'characters', url: 'https://picsum.photos/200/200?random=11' },
  { id: 'a-2', name: 'Марсоход', type: 'image', category: 'characters', url: 'https://picsum.photos/200/200?random=12' },
  { id: 'a-3', name: 'Галактика', type: 'image', category: 'backgrounds', url: 'https://picsum.photos/800/600?random=13' },
  { id: 'a-4', name: 'Кристалл', type: 'image', category: 'items', url: 'https://picsum.photos/100/100?random=14' }
];
