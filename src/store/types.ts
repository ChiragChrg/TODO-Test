export type ListColor =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'mint'
  | 'teal'
  | 'blue'
  | 'indigo'
  | 'purple'
  | 'pink'
  | 'brown'
  | 'gray'

/** iOS system colours used for list icons and titles. */
export const LIST_COLORS: Record<ListColor, string> = {
  red: '#ff3b30',
  orange: '#ff9500',
  yellow: '#ffcc00',
  green: '#34c759',
  mint: '#00c7be',
  teal: '#30b0c7',
  blue: '#007aff',
  indigo: '#5856d6',
  purple: '#af52de',
  pink: '#ff2d55',
  brown: '#a2845e',
  gray: '#8e8e93',
}

export const LIST_COLOR_NAMES = Object.keys(LIST_COLORS) as ListColor[]

export type Priority = 'none' | 'low' | 'medium' | 'high'
export const PRIORITIES: Priority[] = ['none', 'low', 'medium', 'high']

export interface TodoList {
  id: string
  name: string
  color: ListColor
  createdAt: number
}

export interface Task {
  id: string
  listId: string
  title: string
  notes?: string
  /** Local calendar date, YYYY-MM-DD. */
  due?: string
  /** Local time, HH:mm. Only meaningful with a due date. */
  time?: string
  priority: Priority
  flagged: boolean
  completed: boolean
  completedAt?: number
  createdAt: number
  order: number
}

export interface State {
  version: 1
  lists: TodoList[]
  tasks: Task[]
}

export type SmartListId = 'today' | 'scheduled' | 'all' | 'flagged'
export const SMART_LIST_IDS: SmartListId[] = ['today', 'scheduled', 'all', 'flagged']
