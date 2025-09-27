<?php
// index.php (Front Controller)

// ----------------------------------------------------
// 1. Basic setup
// ----------------------------------------------------
declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', '1');


if (session_status() === PHP_SESSION_NONE) {
    session_start();
    $_SESSION['gallery']    = [];
    $_SESSION['galleryIdx'] = 0;
}


require __DIR__ . '/../vendor/autoload.php';

// ----------------------------------------------------
// 2. Routing
// ----------------------------------------------------

// Parse the request URI (ignoring query string)
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
switch ($path) {
    case '/':
        homeHandler();
        break;
    case '/about':
        aboutHandler();
        break;
    case '/gallery':
        galleryHandler();

        break;
    case '/pic':
        picHandler($_SESSION['galleryIdx']);
        break;
    default:
        notFoundHandler();
        break;
}


// ----------------------------------------------------
// 4. Handlers
// ----------------------------------------------------
function homeHandler()
{
    $file = __DIR__ . '/resources/index.html';
    if (file_exists($file)) {
        // Return static HTML file
        header('Content-Type: text/html; charset=utf-8');
        readfile($file);
    } else {
        http_response_code(500);
        echo "<h1>500 Internal Server Error</h1><p>index.html not found.</p>";
    }
}


function picHandler(int $index)
{
    $dir   = __DIR__ . '/gallery'; // change to target directory
    $files = [];

    if ($handle = opendir($dir)) {
        while (false !== ($entry = readdir($handle))) {
            if ($entry !== "." && $entry !== "..") {
                $path    = $dir . DIRECTORY_SEPARATOR . $entry;
                $files[] = [
                    "name"     => $entry,
                    "type"     => is_dir($path) ? "directory" : "file",
                    "size"     => is_file($path) ? filesize($path) : null,
                    "modified" => date("Y-m-d H:i:s", filemtime($path))
                ];
            }
        }
        closedir($handle);
    }

    usort($files, function ($a, $b) {
        return $b[ 'modified' ] <=> $a[ 'modified' ];
    });
    $file =$dir . '/'.  $files[ $index ][ 'name'];

    $mime = mime_content_type($file);
    header("Content-Type: $mime");
    header('Content-Length: ' . filesize($file));
    readfile($file);
    exit();
}

function aboutHandler()
{
    echo "<h1>About</h1><p>About this site…</p>";
}

function galleryHandler()
{
    $dir   = __DIR__ . '/gallery'; // change to target directory
    $files = [];

    if ($handle = opendir($dir)) {
        while (false !== ($entry = readdir($handle))) {
            if ($entry !== "." && $entry !== "..") {
                $path = $dir . DIRECTORY_SEPARATOR . $entry;
//                $files[] = [
//                    "name"     => $entry,
//                    "type"     => is_dir($path) ? "directory" : "file",
//                    "size"     => is_file($path) ? filesize($path) : null,
//                    "modified" => date("Y-m-d H:i:s", filemtime($path))
//                ];
                $files[] = $entry;
            }
        }
        closedir($handle);
    }
    header('Content-Type: application/json');
    echo json_encode($files, JSON_PRETTY_PRINT);
}

function notFoundHandler()
{
    http_response_code(404);
    echo "<h1>404 Not Found</h1>";
}
