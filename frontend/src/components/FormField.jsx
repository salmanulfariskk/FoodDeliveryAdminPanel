import React from 'react';
import { ErrorMessage } from 'formik';



export function TextInput(props) {
  const { field, form, label, placeholder = '', type = 'text', ...rest } = props;
  const name = field?.name ?? props.name;

  return (
    <div className="w-full">
      {label && <label htmlFor={name} className="block text-sm font-medium mb-1">{label}</label>}
      <input
        id={name}
        {...field}
        type={type}
        placeholder={placeholder}
        className="p-2 border rounded w-full"
        {...rest}
      />
      <ErrorMessage name={name} component="div" className="text-red-600 text-sm mt-1" />
    </div>
  );
}

export function SelectField(props) {
  const { field, form, label, options = [], ...rest } = props;
  const name = field?.name ?? props.name;

  return (
    <div className="w-full">
      {label && <label htmlFor={name} className="block text-sm font-medium mb-1">{label}</label>}
      <select id={name} {...field} className="p-2 border rounded w-full" {...rest}>
        <option value="">Select</option>
        {options.map(opt => {
          const value = opt.value ?? opt._id;
          const labelText = opt.label ?? opt.name ?? String(value);
          return <option key={value} value={value}>{labelText}</option>;
        })}
      </select>
      <ErrorMessage name={name} component="div" className="text-red-600 text-sm mt-1" />
    </div>
  );
}