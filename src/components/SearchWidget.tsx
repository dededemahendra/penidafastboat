import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Search, ArrowRightLeft, Repeat, ArrowRight } from 'lucide-react'
import { LOCATIONS } from '@/lib/constants'
import { searchSchema, type SearchValues } from '@/lib/validators'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

interface SearchWidgetProps {
  defaultValues?: Partial<SearchValues>
  compact?: boolean
}

export default function SearchWidget({
  defaultValues,
  compact = false,
}: SearchWidgetProps) {
  const navigate = useNavigate()
  const now = new Date()
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  const form = useForm<SearchValues>({
    resolver: zodResolver(searchSchema) as any,
    defaultValues: {
      origin: defaultValues?.origin ?? '',
      destination: defaultValues?.destination ?? '',
      date: defaultValues?.date ?? '',
      passengers: defaultValues?.passengers ?? 1,
      tripType: defaultValues?.tripType ?? 'one-way',
      returnDate: defaultValues?.returnDate ?? '',
    },
  })

  const selectedOrigin = form.watch('origin')
  const tripType = form.watch('tripType')
  const departureDate = form.watch('date')

  function handleSwap() {
    const origin = form.getValues('origin')
    const destination = form.getValues('destination')
    if (origin || destination) {
      form.setValue('origin', destination)
      form.setValue('destination', origin)
    }
  }

  function onSubmit(values: SearchValues) {
    navigate({
      to: '/search',
      search: {
        ...values,
        returnDate: values.tripType === 'round-trip' ? values.returnDate : undefined,
      },
    })
  }

  const isRoundTrip = tripType === 'round-trip'

  if (compact) {
    return (
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="rounded-xl border border-border bg-card p-3 shadow-sm"
        >
          {/* Trip Type Toggle */}
          <div className="mb-3 flex gap-1">
            <Button
              type="button"
              variant={!isRoundTrip ? 'default' : 'outline'}
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => {
                form.setValue('tripType', 'one-way')
                form.setValue('returnDate', '')
              }}
            >
              <ArrowRight className="h-3 w-3" />
              One-way
            </Button>
            <Button
              type="button"
              variant={isRoundTrip ? 'default' : 'outline'}
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => form.setValue('tripType', 'round-trip')}
            >
              <Repeat className="h-3 w-3" />
              Round-trip
            </Button>
          </div>

          <div className={`grid items-end gap-2 grid-cols-2 sm:grid-cols-3 ${isRoundTrip ? 'lg:grid-cols-[1fr_auto_1fr_1fr_1fr_80px_auto]' : 'lg:grid-cols-[1fr_auto_1fr_1fr_80px_auto]'}`}>
            <FormField
              control={form.control}
              name="origin"
              render={({ field }) => (
                <FormItem>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="From" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {LOCATIONS.map((loc) => (
                        <SelectItem key={loc} value={loc}>
                          {loc}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-full text-muted-foreground hover:text-primary"
              onClick={handleSwap}
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span className="sr-only">Swap origin and destination</span>
            </Button>

            <FormField
              control={form.control}
              name="destination"
              render={({ field }) => (
                <FormItem>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="To" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {LOCATIONS.filter((loc) => loc !== selectedOrigin).map(
                        (loc) => (
                          <SelectItem key={loc} value={loc}>
                            {loc}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      type="date"
                      min={todayStr}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {isRoundTrip && (
              <FormField
                control={form.control}
                name="returnDate"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        type="date"
                        min={departureDate || todayStr}
                        placeholder="Return"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="passengers"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      placeholder="Pax"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="shrink-0 col-span-2 sm:col-span-1">
              <Search className="mr-2 h-4 w-4" />
              Search
            </Button>
          </div>
        </form>
      </Form>
    )
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
      >
        {/* Trip Type Toggle */}
        <div className="flex gap-1">
          <Button
            type="button"
            variant={!isRoundTrip ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5"
            onClick={() => {
              form.setValue('tripType', 'one-way')
              form.setValue('returnDate', '')
            }}
          >
            <ArrowRight className="h-3.5 w-3.5" />
            One-way
          </Button>
          <Button
            type="button"
            variant={isRoundTrip ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5"
            onClick={() => form.setValue('tripType', 'round-trip')}
          >
            <Repeat className="h-3.5 w-3.5" />
            Round-trip
          </Button>
        </div>

        <div className={`grid gap-4 sm:grid-cols-2 ${isRoundTrip ? 'lg:grid-cols-[1fr_auto_1fr_1fr_1fr_1fr_auto]' : 'lg:grid-cols-[1fr_auto_1fr_1fr_1fr_auto]'} lg:items-end`}>
          <FormField
            control={form.control}
            name="origin"
            render={({ field }) => (
              <FormItem>
                <FormLabel>From</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Origin" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {LOCATIONS.map((loc) => (
                      <SelectItem key={loc} value={loc}>
                        {loc}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="hidden items-center justify-center lg:flex">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 rounded-full text-muted-foreground hover:text-primary"
              onClick={handleSwap}
            >
              <ArrowRightLeft className="h-4 w-4" />
              <span className="sr-only">Swap origin and destination</span>
            </Button>
          </div>

          <FormField
            control={form.control}
            name="destination"
            render={({ field }) => (
              <FormItem>
                <FormLabel>To</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Destination" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {LOCATIONS.filter((loc) => loc !== selectedOrigin).map(
                      (loc) => (
                        <SelectItem key={loc} value={loc}>
                          {loc}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{isRoundTrip ? 'Departure' : 'Date'}</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    min={todayStr}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {isRoundTrip && (
            <FormField
              control={form.control}
              name="returnDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Return</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      min={departureDate || todayStr}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="passengers"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Passengers</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    placeholder="1"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" size="lg" className="sm:col-span-2 lg:col-span-1">
            <Search className="mr-2 h-4 w-4" />
            Search
          </Button>
        </div>
      </form>
    </Form>
  )
}
