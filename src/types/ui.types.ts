export interface Point {
    x: number;
    y: number;
    pressure?: number;
}

export interface Stroke {
    points: Point[];
    color: string;
    width: number;
    isEraser?: boolean;
}

export interface SketchPage {
    id: string;
    strokes: Stroke[];
    createdAt: number;
}

export interface SelectionSlot {
    sectionId: string;
    slotId: string;
}
