<?php
// Router for built-in PHP web server, for testing and development.  To use:
// php -S localhost:8000 -t public router.php

$uri  = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = __DIR__ . '/public/' . $uri;

// If the request is for an existing file inside /public, serve it
if (php_sapi_name() === 'cli-server' && is_file($file)) {
    return false;
}

// Otherwise, send everything through the front controller
require __DIR__ . '/public/index.php';
