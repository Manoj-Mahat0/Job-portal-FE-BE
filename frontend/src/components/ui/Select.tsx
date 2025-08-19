import React, { useState, useRef, useEffect } from 'react';

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  children: React.ReactNode;
  placeholder?: string;
  className?: string;
}

interface SelectTriggerProps {
  children: React.ReactNode;
  className?: string;
}

interface SelectContentProps {
  children: React.ReactNode;
  className?: string;
}

interface SelectItemProps {
  value: string;
  children: React.ReactNode;
  className?: string;
}

interface SelectValueProps {
  placeholder?: string;
  children?: React.ReactNode;
}

const Select: React.FC<SelectProps> = ({ children, value, onValueChange, placeholder, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedValue, setSelectedValue] = useState(value);
  const selectRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedValue(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSelect = (newValue: string) => {
    setSelectedValue(newValue);
    onValueChange(newValue);
    setIsOpen(false);
  };

  return (
    <div ref={selectRef} className={`relative ${className || ''}`}>
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          if (child.type === SelectTrigger) {
            return React.cloneElement(child, {
              onClick: () => setIsOpen(!isOpen),
              isOpen,
              selectedValue,
              placeholder
            });
          }
          if (child.type === SelectContent && isOpen) {
            return React.cloneElement(child, {
              onSelect: handleSelect,
              selectedValue
            });
          }
        }
        return null;
      })}
    </div>
  );
};

const SelectTrigger: React.FC<SelectTriggerProps & { onClick: () => void; isOpen: boolean; selectedValue: string; placeholder?: string }> = ({ 
  children, 
  className, 
  onClick, 
  isOpen, 
  selectedValue, 
  placeholder 
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-10 w-full items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${className || ''}`}
    >
      <span className={selectedValue ? 'text-gray-900' : 'text-gray-500'}>
        {selectedValue || placeholder || 'Select...'}
      </span>
      <svg
        className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    </button>
  );
};

const SelectContent: React.FC<SelectContentProps & { onSelect: (value: string) => void; selectedValue: string }> = ({ 
  children, 
  className, 
  onSelect, 
  selectedValue 
}) => {
  return (
    <div className={`absolute z-50 mt-1 w-full rounded-md border border-gray-300 bg-white shadow-lg ${className || ''}`}>
      <div className="py-1">
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child)) {
            if (child.type === SelectItem) {
              return React.cloneElement(child, {
                onSelect,
                isSelected: child.props.value === selectedValue
              });
            }
          }
          return null;
        })}
      </div>
    </div>
  );
};

const SelectItem: React.FC<SelectItemProps & { onSelect: (value: string) => void; isSelected: boolean }> = ({ 
  value, 
  children, 
  className, 
  onSelect, 
  isSelected 
}) => {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={`block w-full px-3 py-2 text-left text-sm hover:bg-gray-100 focus:bg-gray-100 focus:outline-none ${
        isSelected ? 'bg-blue-50 text-blue-900' : 'text-gray-900'
      } ${className || ''}`}
    >
      {children}
    </button>
  );
};

const SelectValue: React.FC<SelectValueProps> = ({ children, placeholder }) => {
  return <span>{children || placeholder}</span>;
};

export {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
};
