import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Search, MapPin, Building2, Hash, Loader2, X, Compass } from 'lucide-react';
import { apiClient, ApiResponse } from '../lib/api';
import { LocationSuggestion, LocationSuggestApiResponse } from '../types/listing.types';

interface LocationSearchBarProps {
  initialValue?: string;
  placeholder?: string;
  onSearch: (value: string, suggestion?: LocationSuggestion) => void;
  onChange?: (value: string) => void;
  className?: string;
  inputClassName?: string;
  autoFocus?: boolean;
  showSubmitButton?: boolean;
  submitButtonText?: string;
}

export const LocationSearchBar: React.FC<LocationSearchBarProps> = ({
  initialValue = '',
  placeholder = 'Search by city, locality, PIN code or state',
  onSearch,
  onChange,
  className = '',
  inputClassName = '',
  autoFocus = false,
  showSubmitButton = false,
  submitButtonText = 'Search',
}) => {
  const [inputValue, setInputValue] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [hasNoResults, setHasNoResults] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef(0);

  // Synchronize when initialValue prop changes (e.g. Back/Forward navigation)
  useEffect(() => {
    setInputValue(initialValue);
  }, [initialValue]);

  // Click outside listener to close suggestions dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch suggestions with debounce and stale response cancellation
  useEffect(() => {
    const trimmed = inputValue.trim();

    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsLoading(false);
      setHasNoResults(false);
      setIsOpen(false);
      return;
    }

    const currentRequestId = ++requestIdRef.current;
    setIsLoading(true);
    setHasNoResults(false);

    const timer = setTimeout(async () => {
      try {
        const response = await apiClient.get<ApiResponse<LocationSuggestApiResponse>>(
          `/locations/suggest?q=${encodeURIComponent(trimmed)}`
        );

        if (currentRequestId === requestIdRef.current) {
          const list = response.data?.suggestions || [];
          setSuggestions(list);
          setHasNoResults(list.length === 0);
          setIsOpen(true);
          setHighlightedIndex(-1);
        }
      } catch {
        if (currentRequestId === requestIdRef.current) {
          setSuggestions([]);
          setHasNoResults(false);
        }
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [inputValue]);

  const handleSubmit = useCallback(
    (valueToSubmit?: string, selectedItem?: LocationSuggestion) => {
      const finalVal = (valueToSubmit !== undefined ? valueToSubmit : inputValue).trim();
      setIsOpen(false);
      onSearch(finalVal, selectedItem);
    },
    [inputValue, onSearch]
  );

  const handleSelectSuggestion = (suggestion: LocationSuggestion) => {
    setInputValue(suggestion.value);
    onChange?.(suggestion.value);
    handleSubmit(suggestion.value, suggestion);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
          const selected = suggestions[highlightedIndex];
          if (selected) {
            handleSelectSuggestion(selected);
          }
        } else {
          handleSubmit();
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        break;
      default:
        break;
    }
  };

  const renderBadge = (type: LocationSuggestion['type']) => {
    switch (type) {
      case 'STATE':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-200">
            <Compass className="h-3 w-3" />
            State
          </span>
        );
      case 'PIN_CODE':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
            <Hash className="h-3 w-3" />
            PIN Code
          </span>
        );
      case 'LOCALITY':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
            <Building2 className="h-3 w-3" />
            Locality
          </span>
        );
      case 'CITY':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 border border-teal-200">
            <MapPin className="h-3 w-3" />
            City
          </span>
        );
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="flex items-center w-full">
        <div className="relative flex-1 flex items-center">
          <Search className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            autoFocus={autoFocus}
            onChange={(e) => {
              setInputValue(e.target.value);
              onChange?.(e.target.value);
            }}
            onFocus={() => {
              if (suggestions.length > 0) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-label="Location search"
            className={`w-full pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder-slate-400 bg-white border border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all ${inputClassName}`}
          />
          <div className="absolute right-3 flex items-center gap-1">
            {isLoading && <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />}
            {!isLoading && inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue('');
                  onChange?.('');
                  setSuggestions([]);
                  setIsOpen(false);
                  inputRef.current?.focus();
                }}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition"
                aria-label="Clear search input"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {showSubmitButton && (
          <button
            type="button"
            onClick={() => handleSubmit()}
            className="ml-2 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-emerald-700 transition shrink-0"
          >
            {submitButtonText}
          </button>
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div
          role="listbox"
          aria-label="Location suggestions"
          className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl ring-1 ring-black/5"
        >
          {suggestions.map((item, index) => {
            const isHighlighted = index === highlightedIndex;
            return (
              <div
                key={`${item.type}-${item.value}-${index}`}
                role="option"
                aria-selected={isHighlighted}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => handleSelectSuggestion(item)}
                className={`flex items-center justify-between px-3.5 py-2.5 cursor-pointer text-sm transition-colors ${
                  isHighlighted
                    ? 'bg-emerald-50 text-emerald-950'
                    : 'text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate pr-2">
                  {item.type === 'STATE' ? (
                    <Compass
                      className={`h-4 w-4 shrink-0 ${
                        isHighlighted ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    />
                  ) : (
                    <MapPin
                      className={`h-4 w-4 shrink-0 ${
                        isHighlighted ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    />
                  )}
                  <span className="truncate font-medium">{item.label}</span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="text-[11px] text-slate-400 font-normal">
                      ({item.count} properties)
                    </span>
                  )}
                </div>
                <div className="shrink-0">{renderBadge(item.type)}</div>
              </div>
            );
          })}

          {hasNoResults && !isLoading && (
            <div className="px-4 py-3 text-center text-xs text-slate-500">
              No matching states, cities, localities or PIN codes found.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
