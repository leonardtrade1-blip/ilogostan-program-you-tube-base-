import React from 'react';

const AnimatedListItem: React.FC<{ children: React.ReactNode; index: number }> = ({ children, index }) => {
    return (
        <div style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'forwards' }} className="animate-slide-in-fade opacity-0">
            {children}
        </div>
    );
};

export default AnimatedListItem;