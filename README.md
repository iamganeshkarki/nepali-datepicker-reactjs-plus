# Nepali Datepicker (Bikram Sambat) - React.js Component (Plus)

> Nepali Datepicker (Bikram Sambat) as a ReactJS component

This package is a fork based on [nepali-datepicker-reactjs](https://www.npmjs.com/package/nepali-datepicker-reactjs) v1.1.9 by [Puncoz Nepal](https://github.com/puncoz-official/nepali-datepicker-reactjs), distributed under the original MIT license terms (see [LICENSE](./LICENSE)).

## Install

```bash
npm install --save nepali-datepicker-reactjs-plus

or,

yarn add nepali-datepicker-reactjs-plus
```

## Usage

#### For Typescript
```tsx
import React, { useState } from "react"
import { NepaliDatePicker } from "nepali-datepicker-reactjs-plus"
import "nepali-datepicker-reactjs-plus/dist/index.css"

const App = () => {
    const [date, setDate] = useState<string>("")

    return (
        <form>
            <label htmlFor="date">Date</label>
            <NepaliDatePicker inputClassName="form-control"
                              className=""
                              value={date}
                              onChange={(value: string) => setDate(value)}
                              options={{ calenderLocale: "ne", valueLocale: "en" }} />
        </form>
    )
}

export default App
```

#### For JavaScript
```jsx
import React, { useState } from "react"
import { NepaliDatePicker } from "nepali-datepicker-reactjs-plus"
import "nepali-datepicker-reactjs-plus/dist/index.css"

const App = () => {
    const [date, setDate] = useState("")

    return (
        <form>
            <label htmlFor="date">Date</label>
            <NepaliDatePicker inputClassName="form-control"
                              className=""
                              value={date}
                              onChange={(value) => setDate(value)}
                              options={{ calenderLocale: "ne", valueLocale: "en" }} />
        </form>
    )
}

export default App
```

## License

MIT © [https://github.com/puncoz-official](https://github.com/puncoz-official)
