declare module '@mojs/core' {
  interface ShapeOptions {
    parent?: HTMLElement;
    shape?: string;
    radius?: number | { [key: number]: number };
    fill?: string;
    stroke?: string;
    strokeWidth?: number | { [key: number]: number };
    scale?: number | { [key: number]: number; curve?: string };
    opacity?: number | { [key: number]: number; curve?: string };
    x?: number | { [key: number]: number };
    y?: number | { [key: number]: number };
    duration?: number;
    repeat?: number;
    delay?: number;
    isYoyo?: boolean;
    easing?: string;
  }

  interface TimelineOptions {
    repeat?: number;
  }

  class Shape {
    constructor(options: ShapeOptions);
    play(): this;
    pause(): this;
    stop(): this;
  }

  class Timeline {
    constructor(options?: TimelineOptions);
    add(...shapes: Shape[]): this;
    play(): this;
    pause(): this;
    stop(): this;
  }

  const mojs: {
    Shape: typeof Shape;
    Timeline: typeof Timeline;
  };

  export default mojs;
}
