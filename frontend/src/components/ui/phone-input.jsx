"use client";

import * as React from "react";
import PhoneInputWithCountry from "react-phone-number-input";
import "react-phone-number-input/style.css";

import { cn } from "@/lib/utils";

const PhoneInput = React.forwardRef(
  ({ className, value, onChange, ...props }, ref) => {
    return (
      <PhoneInputWithCountry
        ref={ref}
        international
        defaultCountry="PK"
        countryCallingCodeEditable={false}
        value={value}
        onChange={onChange}
        className={cn(className)}
        numberInputProps={{
          className:
            "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        }}
        {...props}
      />
    );
  }
);

PhoneInput.displayName = "PhoneInput";

export { PhoneInput };