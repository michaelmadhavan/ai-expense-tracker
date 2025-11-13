
import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => {
  return (
    <div className={`bg-surface rounded-lg shadow-lg p-6 ${className}`}>
      {children}
    </div>
  );
};

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 transition-opacity" onClick={onClose}>
      <div className="bg-surface rounded-lg shadow-xl w-full max-w-md m-4 p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'md' | 'sm';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ children, className, variant = 'primary', size = 'md', ...props }, ref) => {
        const baseClasses = 'rounded-md font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center';
        const variantClasses = {
            primary: 'bg-primary text-on-primary hover:bg-indigo-500 focus:ring-primary',
            secondary: 'bg-secondary text-on-primary hover:bg-emerald-500 focus:ring-secondary',
            danger: 'bg-red-600 text-white hover:bg-red-500 focus:ring-red-600',
        };
        const sizeClasses = {
            md: 'px-4 py-2',
            sm: 'px-2 py-1 text-sm',
        }

        return (
            <button ref={ref} className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`} {...props}>
                {children}
            </button>
        );
    }
);

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, ...props }, ref) => {
        return (
            <input
                ref={ref}
                className={`w-full bg-background border border-gray-600 rounded-md px-3 py-2 text-on-surface placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent ${className}`}
                {...props}
            />
        );
    }
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
    ({ children, className, ...props }, ref) => {
        return (
            <select
                ref={ref}
                className={`w-full bg-background border border-gray-600 rounded-md px-3 py-2 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent ${className}`}
                {...props}
            >
                {children}
            </select>
        );
    }
);
