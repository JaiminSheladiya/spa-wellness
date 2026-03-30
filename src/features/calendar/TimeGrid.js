import React from 'react';

/** Horizontal rules across therapist columns (scrolls with content). */
export function TimeGridLines({
  virtualItems,
  headerHeightPx,
  slotHeightPx,
  therapistAreaWidthPx,
  totalHeightPx,
}) {
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: therapistAreaWidthPx,
        height: totalHeightPx,
        pointerEvents: 'none',
      }}
    >
      {virtualItems.map((vItem) => (
        <div
          key={vItem.key}
          style={{
            position: 'absolute',
            left: 0,
            top: headerHeightPx + vItem.start,
            width: therapistAreaWidthPx,
            height: slotHeightPx,
            borderBottom: '1px solid #F3F4F6',
          }}
        />
      ))}
    </div>
  );
}

/** Sticky left gutter: one label per clock hour (slot rows still 15 min for grid alignment). */
export function TimeGridGutter({
  virtualItems,
  startMinutes,
  slotIntervalMinutes,
  headerHeightPx,
  slotHeightPx,
  gutterWidthPx,
  pad2,
  totalHeightPx,
}) {
  return (
    <div
      style={{
        position: 'relative',
        width: gutterWidthPx,
        height: totalHeightPx,
        flex: `0 0 ${gutterWidthPx}px`,
        background: '#fff',
        borderRight: '1px solid #E5E7EB',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ height: headerHeightPx, boxSizing: 'border-box' }} />
      <div style={{ position: 'relative', height: totalHeightPx - headerHeightPx }}>
        {virtualItems.map((vItem) => {
          const slotStartMinutes = startMinutes + vItem.index * slotIntervalMinutes;
          const isHourTick = slotStartMinutes % 60 === 0;
          return (
            <div
              key={vItem.key}
              style={{
                position: 'absolute',
                left: 0,
                top: vItem.start,
                width: gutterWidthPx,
                height: slotHeightPx,
                borderBottom: isHourTick ? '1px solid #E5E7EB' : '1px solid transparent',
                color: '#6B7280',
                fontSize: 11,
                display: 'flex',
                alignItems: 'flex-start',
                paddingTop: 4,
                paddingLeft: 8,
                paddingRight: 4,
                boxSizing: 'border-box',
              }}
            >
              {isHourTick ? `${pad2(Math.floor(slotStartMinutes / 60))}:${pad2(slotStartMinutes % 60)}` : ''}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default TimeGridLines;
