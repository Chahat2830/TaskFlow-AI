export interface Task {
  id: string;
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  dueDate?: string;
}

export interface BoardList {
  id: string;
  title: string;
  cards: Task[];
}

export interface Board {
  id: string;
  title: string;
  description: string;
  lists: BoardList[];
}