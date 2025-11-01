import React from 'react';
import { Input, Select, FileInput, TextArea } from './FormElements';



export function FormikTextInput(props) {
  return <Input {...props} />;
}

export function FormikSelect(props) {
  return <Select {...props} />;
}

export function FormikFileInput(props) {
  return <FileInput {...props} />;
}

export function FormikTextArea(props) {
  return <TextArea {...props} />;
}