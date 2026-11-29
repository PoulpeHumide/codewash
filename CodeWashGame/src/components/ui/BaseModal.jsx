import React from 'react';
import ReactDOM from 'react-dom';
import { X } from 'lucide-react';

const BaseModal = ({ zIndex = 'z-50', borderClassName, onClose, children, portal = false }) => {
    const modal = (
        <div className={`fixed inset-0 ${zIndex} flex items-center justify-center`}>
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>
            <div
                className={`relative bg-stone-900 border-4 ${borderClassName} rounded-2xl p-8 max-w-md mx-4 shadow-2xl`}
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                >
                    <X size={24} />
                </button>
                {children}
            </div>
        </div>
    );

    return portal ? ReactDOM.createPortal(modal, document.body) : modal;
};

export default BaseModal;
