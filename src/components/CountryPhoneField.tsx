import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  formatPhoneInput,
  SUPPORTED_COUNTRIES,
  type SupportedCountry,
} from "@/lib/phoneRegistration";

type CountryPhoneFieldProps = {
  country: SupportedCountry | null;
  phone: string;
  onCountryChange: (country: SupportedCountry) => void;
  onPhoneChange: (phone: string) => void;
};

const CountryPhoneField = ({
  country,
  phone,
  onCountryChange,
  onPhoneChange,
}: CountryPhoneFieldProps) => {
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);

  const selectCountry = (nextCountry: SupportedCountry) => {
    onCountryChange(nextCountry);
    onPhoneChange("");
    setCountryPickerOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="phone-country">Country</Label>
        <Popover open={countryPickerOpen} onOpenChange={setCountryPickerOpen}>
          <PopoverTrigger asChild>
            <Button
              id="phone-country"
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={countryPickerOpen}
              aria-label={country ? `Country: ${country.name}` : "Choose country"}
              className="h-12 w-full justify-between px-3 text-left font-normal"
            >
              {country ? (
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true">{country.flag}</span>
                  <span className="min-w-0 truncate">{country.name}</span>
                  <span className="shrink-0 text-muted-foreground">+{country.callingCode}</span>
                </span>
              ) : (
                <span className="text-muted-foreground">Choose a country</span>
              )}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-[calc(100vw-2rem)] p-0 sm:w-80">
            <Command>
              <CommandInput placeholder="Search countries..." />
              <CommandList className="max-h-72">
                <CommandEmpty>No country found.</CommandEmpty>
                <CommandGroup>
                  {SUPPORTED_COUNTRIES.map((supportedCountry) => (
                    <CommandItem
                      key={supportedCountry.iso2}
                      value={`${supportedCountry.name} ${supportedCountry.callingCode} ${supportedCountry.iso2}`}
                      onSelect={() => selectCountry(supportedCountry)}
                      className="gap-3"
                    >
                      <span aria-hidden="true">{supportedCountry.flag}</span>
                      <span className="min-w-0 flex-1 truncate">{supportedCountry.name}</span>
                      <span className="text-muted-foreground">+{supportedCountry.callingCode}</span>
                      <Check
                        aria-hidden="true"
                        className={`h-4 w-4 ${country?.iso2 === supportedCountry.iso2 ? "opacity-100" : "opacity-0"}`}
                      />
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone-number">Phone number</Label>
        <Input
          id="phone-number"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder={country ? "Enter your phone number" : "Choose your country first"}
          value={phone}
          disabled={!country}
          onChange={(event) => onPhoneChange(formatPhoneInput(event.target.value, country))}
          className="h-12"
        />
      </div>
    </div>
  );
};

export default CountryPhoneField;