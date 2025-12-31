import { useId } from 'react';
import { useDraggable } from '@dnd-kit/core';
import clsx from 'clsx';

const CHIP_COLORS = {
    1: 'bg-white',
    5: 'bg-red-600',
    25: 'bg-green-600',
    100: 'bg-slate-900',
    500: 'bg-purple-700',
    1000: 'bg-yellow-500',
};

const Chip = ({ value, id, isDraggable = true, isStatic = false }) => {
    const { attributes, listeners, setNodeRef, transform } = useDraggable({
        id: id || `chip-${value}-${Math.random()}`,
        data: { value },
        disabled: !isDraggable || isStatic,
    });

    const RING_COLORS = {
        1: 'rgba(0,0,0,0.35)',
        5: 'rgba(255,255,255,0.55)',
        25: 'rgba(255,255,255,0.45)',
        100: 'rgba(255,255,255,0.35)',
        500: 'rgba(255,255,255,0.4)',
        1000: 'rgba(0,0,0,0.4)',
    };

    const maskId = useId();
    const ringColor = RING_COLORS[value] || 'rgba(0,0,0,0.3)';

    const style = transform && !isStatic ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    } : undefined;

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...listeners}
            {...attributes}
            className={clsx(
                "relative flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95",
                isDraggable ? "touch-none hover:-translate-y-1" : "pointer-events-none",
                "w-20 h-20 lg:w-24 lg:h-24"
            )}
        >
            {/* Main chip body with texture */}
            <div className={clsx(
                "absolute inset-0 rounded-full flex items-center justify-center",
                CHIP_COLORS[value] || CHIP_COLORS[1],
                "shadow-lg"
            )}
                style={{
                    boxShadow: '0 8px 16px rgba(0,0,0,0.3), inset 0 -2px 4px rgba(0,0,0,0.2)'
                }}>

                {/* White center label circle */}
                <div className="relative rounded-full flex flex-col items-center justify-center w-14 h-14 lg:w-16 lg:h-16 bg-white z-20"
                    style={{
                        boxShadow: 'inset 0 3px 8px rgba(0,0,0,0.15), inset 0 -2px 4px rgba(0,0,0,0.1), 0 4px 8px rgba(0,0,0,0.2)'
                    }}>

                    {/* Gold gradient border with dark outer ring */}

                    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
                        <defs>
                            <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%"> <stop offset="0%" style={{ stopColor: '#f4d03f', stopOpacity: 1 }} /> <stop offset="50%" style={{ stopColor: '#d4af37', stopOpacity: 1 }} /> <stop offset="100%" style={{ stopColor: '#b8960f', stopOpacity: 1 }} /> </linearGradient>
                        </defs>
                        <circle cx="50" cy="50" r="46" fill="none" stroke="url(#goldGradient)" strokeWidth="8" />
                    </svg>

                    {/* Denomination text */}
                    <span
                        className="font-black text-[16px] lg:text-[20px] leading-tight z-10 text-black"
                        style={{ fontFamily: "'EB Garamond', serif" }}
                    >
                        ${value}
                    </span>
                </div>


            </div>

            {/* Decorative outer ring */}
            <div className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                    border: '1px solid rgba(0,0,0,0.1)',
                    boxShadow: 'inset 0 0 8px rgba(0,0,0,0.1)'
                }}
            />

            {/* SVG 6 dash border pattern */}
            <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                style={{ zIndex: 10 }}
            >
                <defs>
                    <mask id={maskId}>
                        {/* everything visible */}
                        <rect width="100" height="100" fill="white" />

                        {/* dash cutouts */}
                        <g fill="black">
                            <rect x="38" y="0" width="24" height="12" rx="6" />
                            {[60, 120, 180, 240, 300].map((deg) => (
                                <g
                                    key={deg}
                                    transform={`translate(50,50) rotate(${deg}) translate(-50,-50)`}
                                >
                                    <rect x="38" y="0" width="24" height="12" rx="6" />
                                </g>
                            ))}
                        </g>
                    </mask>
                </defs>

                {/* solid outer ring (fully inside chip bounds) */}
                <circle
                    cx="50"
                    cy="50"
                    r="45"
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="10"
                    mask={`url(#${maskId})`}
                />
            </svg>
        </div>
    );
};

export default Chip;