import React from 'react';

const MaskedInputSlots = ({ inputRef, value, onChange, maxLength, onSlotClick, children }) => (
    <div className="relative w-full flex justify-center mb-4" onClick={onSlotClick}>
        <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={onChange}
            className="absolute inset-0 opacity-0 cursor-pointer"
            autoFocus
            maxLength={maxLength}
        />
        {children}
    </div>
);

export default MaskedInputSlots;
