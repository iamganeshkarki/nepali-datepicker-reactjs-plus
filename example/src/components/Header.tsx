import React, { FunctionComponent } from "react"
import logo from "./../logo.svg"

const Header: FunctionComponent = () => (
    <header className="header">
        <img src={logo} alt="" width="56" height="56" />
        <div>
            <h1>Nepali Datepicker Plus</h1>
            <p>Bikram Sambat date and date range pickers for React.</p>
        </div>
    </header>
)

export default Header
