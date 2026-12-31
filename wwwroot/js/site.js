// Please see documentation at https://learn.microsoft.com/aspnet/core/client-side/bundling-and-minification
// for details on configuring this project to bundle and minify static web assets.

// Write your JavaScript code.

const navbar = document.getElementById('navbar')

function openSidebar() {
    navbar.classList.add('show')
}

function closeSidebar() {
    navbar.classList.remove('show')
}

// The page is built ahead of time, so the year in it is the year of the last deploy
document.getElementById('copyright-year').textContent = new Date().getFullYear()
