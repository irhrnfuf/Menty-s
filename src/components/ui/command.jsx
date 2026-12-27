import * as React from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';

const Command = React.forwardRef(({ className = '', ...props }, ref) => (
  <CommandPrimitive
    ref={ref}
    className={`menty-cmd-root ${className}`.trim()}
    {...props}
  />
));
Command.displayName = CommandPrimitive.displayName;

const CommandInput = React.forwardRef(({ className = '', ...props }, ref) => (
  <div className="menty-cmd-input-wrap" cmdk-input-wrapper="">
    <Search className="menty-cmd-search-icon" size={16} aria-hidden="true" />
    <CommandPrimitive.Input
      ref={ref}
      className={`menty-cmd-input ${className}`.trim()}
      {...props}
    />
  </div>
));
CommandInput.displayName = CommandPrimitive.Input.displayName;

const CommandList = React.forwardRef(({ className = '', ...props }, ref) => (
  <CommandPrimitive.List
    ref={ref}
    className={`menty-cmd-list ${className}`.trim()}
    {...props}
  />
));
CommandList.displayName = CommandPrimitive.List.displayName;

const CommandEmpty = React.forwardRef((props, ref) => (
  <CommandPrimitive.Empty ref={ref} className="menty-cmd-empty" {...props} />
));
CommandEmpty.displayName = CommandPrimitive.Empty.displayName;

const CommandGroup = React.forwardRef(({ className = '', ...props }, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className={`menty-cmd-group ${className}`.trim()}
    {...props}
  />
));
CommandGroup.displayName = CommandPrimitive.Group.displayName;

const CommandSeparator = React.forwardRef(({ className = '', ...props }, ref) => (
  <CommandPrimitive.Separator
    ref={ref}
    className={`menty-cmd-separator ${className}`.trim()}
    {...props}
  />
));
CommandSeparator.displayName = CommandPrimitive.Separator.displayName;

const CommandItem = React.forwardRef(({ className = '', ...props }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={`menty-cmd-item ${className}`.trim()}
    {...props}
  />
));
CommandItem.displayName = CommandPrimitive.Item.displayName;

function CommandShortcut({ className = '', ...props }) {
  return (
    <span className={`menty-cmd-shortcut ${className}`.trim()} {...props} />
  );
}

export {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator
};
