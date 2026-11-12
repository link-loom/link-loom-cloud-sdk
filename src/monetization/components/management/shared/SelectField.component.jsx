import React from "react";
import { Autocomplete, TextField } from "@mui/material";

const flattenLabel = (node) => {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }

  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(flattenLabel).join("");
  }

  return flattenLabel(node.props?.children);
};

const optionsFromChildren = (children) =>
  React.Children.toArray(children)
    .filter((child) => React.isValidElement(child))
    .map((child) => ({
      value: child.props.value ?? "",
      label: flattenLabel(child.props.children),
      disabled: Boolean(child.props.disabled),
    }));

/**
 * A pick-one list for forms. Every list in a form is an autocomplete, so a long catalog can be typed
 * into instead of scrolled. It takes the options as `MenuItem` children and answers `onChange` with the
 * same `{ target: { value } }` event a `TextField select` gives, which keeps the callers unchanged.
 */
function SelectField({ children, value = "", onChange = () => {}, SelectProps = {}, disabled = false, ...fieldProps }) {
  const options = optionsFromChildren(children);
  const selected = options.find((option) => option.value === value) || null;
  const emptyDisplay = !selected && typeof SelectProps.renderValue === "function" ? SelectProps.renderValue(value) : "";

  return (
    <Autocomplete
      options={options}
      value={selected}
      disabled={disabled}
      disableClearable
      autoHighlight
      openOnFocus
      fullWidth={fieldProps.fullWidth}
      sx={fieldProps.sx}
      size={fieldProps.size}
      getOptionLabel={(option) => option.label}
      getOptionDisabled={(option) => option.disabled}
      isOptionEqualToValue={(option, current) => option.value === current.value}
      onChange={(event, option) => onChange({ target: { value: option?.value ?? "" } })}
      renderInput={(params) => {
        const { sx, fullWidth, size, InputProps, ...textFieldProps } = fieldProps;
        const adornment = InputProps?.endAdornment;

        return (
          <TextField
            {...params}
            {...textFieldProps}
            fullWidth={fullWidth}
            size={size}
            placeholder={emptyDisplay || textFieldProps.placeholder}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {adornment}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        );
      }}
    />
  );
}

export default SelectField;
