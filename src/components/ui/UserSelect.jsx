import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { userService } from "../../services/userService";

const EMPTY_USERS = [];

/**
 * High-performance, debounced, searchable user select component.
 *
 * Requirements satisfied:
 *  - Searchable box (input + dropdown list with search)
 *  - Returns top 10 paginated results on click / search
 *  - 250ms debounced search when user types
 *  - Keyboard navigation (Arrow keys, Enter, Escape)
 *  - Click outside dismissal & clear selection button
 *
 * Props:
 *   value          - Selected user ID (string)
 *   onChange       - Callback receiving selected user ID (string)
 *   users          - Optional initial array of users [{ _id, name, email }]
 *   placeholder    - Input placeholder text (e.g. "Select User")
 *   allOptionLabel - Optional label for clear/all option (e.g. "All staff", "All assignees", "Unassigned")
 *   inputId        - HTML id for label association
 *   disabled       - Disable state
 */
export default function UserSelect({
  value = "",
  onChange,
  users = EMPTY_USERS,
  placeholder = "Select User",
  allOptionLabel = "",
  inputId = "user-select-input",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listRef = useRef(null);
  const fetchRequestId = useRef(0);

  // Debounce typed search query by 250ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch / update top 10 paginated users whenever dropdown opens or debouncedQuery changes
  useEffect(() => {
    if (!open) return;

    const requestId = ++fetchRequestId.current;
    setLoading(true);

    const queryParams = {
      page: 1,
      limit: 10,
      ...(debouncedQuery ? { search: debouncedQuery } : {}),
    };

    userService.list(queryParams)
      .then((data) => {
        if (requestId !== fetchRequestId.current) return;
        const fetchedItems = Array.isArray(data) ? data : (data?.items || data?.users || []);
        
        // Merge currently selected user if present and not in fetched top 10 results
        setOptions((prevOptions) => {
          let list = fetchedItems;
          if (value) {
            const hasSelected = list.some((u) => String(u._id || u.id) === String(value));
            if (!hasSelected) {
              const existingSelected = prevOptions.find((u) => String(u._id || u.id) === String(value))
                || (Array.isArray(users) ? users.find((u) => String(u._id || u.id) === String(value)) : null);
              if (existingSelected) {
                list = [existingSelected, ...list];
              }
            }
          }
          return list;
        });
      })
      .catch(() => {
        if (requestId !== fetchRequestId.current) return;
        // Fallback to local users prop sliced to top 10 if API call fails
        if (Array.isArray(users) && users.length > 0) {
          const filtered = users.filter((u) => 
            !debouncedQuery || 
            (u.name || "").toLowerCase().includes(debouncedQuery.toLowerCase()) ||
            (u.email || "").toLowerCase().includes(debouncedQuery.toLowerCase())
          ).slice(0, 10);
          setOptions(filtered);
        } else {
          setOptions([]);
        }
      })
      .finally(() => {
        if (requestId === fetchRequestId.current) {
          setLoading(false);
        }
      });
  }, [open, debouncedQuery, value, users]);

  // Resolve label of currently selected user
  const selectedUser = options.find((u) => String(u._id || u.id) === String(value))
    || (Array.isArray(users) ? users.find((u) => String(u._id || u.id) === String(value)) : null);

  const displayLabel = selectedUser ? selectedUser.name : (allOptionLabel || placeholder);

  // Click outside listener
  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery("");
      setDebouncedQuery("");
      setFocusedIndex(-1);
    }
  }, [open]);

  function handleSelect(user) {
    const selectedId = user ? (user._id || user.id) : "";
    onChange(selectedId);
    setOpen(false);
  }

  function handleClear(e) {
    e.stopPropagation();
    onChange("");
    setOpen(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (open) {
      const itemsCount = (allOptionLabel ? 1 : 0) + options.length;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIndex((prev) => (prev < itemsCount - 1 ? prev + 1 : prev));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIndex((prev) => (prev > 0 ? prev - 1 : prev));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (allOptionLabel && focusedIndex === 0) {
          handleSelect(null);
        } else {
          const userIdx = allOptionLabel ? focusedIndex - 1 : focusedIndex;
          if (userIdx >= 0 && userIdx < options.length) {
            handleSelect(options[userIdx]);
          }
        }
      }
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <button
          id={inputId}
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={handleKeyDown}
          aria-expanded={open}
          aria-haspopup="listbox"
          className={`input flex w-full cursor-pointer items-center justify-between pr-10 text-left transition ${
            selectedUser ? "font-semibold text-slate-900" : "text-slate-500"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <span className="truncate">{displayLabel}</span>
        </button>

        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus:outline-none"
              aria-label="Clear user selection"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown
            size={16}
            className={`pointer-events-none text-slate-400 transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {open && (
        <div className="absolute left-0 z-50 mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-slate-900/5">
          <div className="relative mb-2">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              className="input h-9 w-full text-[13px]"
              style={{ paddingLeft: "2.25rem" }}
              placeholder="Search user by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />
          </div>

          <div ref={listRef} className="max-h-56 overflow-y-auto" role="listbox">
            {allOptionLabel && (
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => handleSelect(null)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition ${
                  focusedIndex === 0 ? "bg-blue-100 text-[#191D7C]" : !value ? "bg-blue-50 font-bold text-[#191D7C]" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>{allOptionLabel}</span>
                {!value && <Check size={15} className="text-[#191D7C]" />}
              </button>
            )}

            {loading ? (
              <div className="flex items-center gap-2 px-3 py-3 text-[12px] text-slate-400">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-[#191D7C]" />
                Loading users...
              </div>
            ) : options.length === 0 ? (
              <div className="px-3 py-3 text-[12px] text-slate-400 text-center">
                No users found
              </div>
            ) : (
              options.map((u, idx) => {
                const isSelected = String(u._id || u.id) === String(value);
                const itemIndex = allOptionLabel ? idx + 1 : idx;
                const isFocused = focusedIndex === itemIndex;
                return (
                  <button
                    key={u._id || u.id || idx}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(u)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition ${
                      isFocused
                        ? "bg-blue-100 text-[#191D7C]"
                        : isSelected
                        ? "bg-blue-50 font-bold text-[#191D7C]"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-800">{u.name}</div>
                      {u.email && <div className="truncate text-[11px] text-slate-400">{u.email}</div>}
                    </div>
                    {isSelected && <Check size={15} className="shrink-0 text-[#191D7C]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
