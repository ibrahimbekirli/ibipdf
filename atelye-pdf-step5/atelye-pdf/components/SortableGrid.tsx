"use client";

import type { ReactNode } from "react";
import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter,
  useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, rectSortingStrategy,
  sortableKeyboardCoordinates, useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export type HandleProps = Record<string, unknown>;

function Item({ id, children }: { id: string; children: (h: HandleProps, dragging: boolean) => ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined, position: "relative" }}
      className={isDragging ? "opacity-60" : ""}
    >
      {children({ ...attributes, ...listeners }, isDragging)}
    </div>
  );
}

type Props<T extends { id: string }> = {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, index: number, handle: HandleProps, dragging: boolean) => ReactNode;
  className?: string;
};

export default function SortableGrid<T extends { id: string }>({ items, onChange, renderItem, className }: Props<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    if (from >= 0 && to >= 0) onChange(arrayMove(items, from, to));
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
        <div className={className}>
          {items.map((item, idx) => (
            <Item key={item.id} id={item.id}>
              {(handle, dragging) => renderItem(item, idx, handle, dragging)}
            </Item>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
