<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */

// Paritas Rust: GET / redirect ke playground GraphQL.
$routes->get('/', static fn () => redirect()->to('/graphql'));

// Health check (paritas: {"status":"healthy","timestamp":RFC3339}).
$routes->get('/api/health', 'Api\Health::index');

// GraphQL (diisi sesi 2: Schema + Types + resolvers).
$routes->post('/graphql', 'Graphql::handle');
$routes->get('/graphql', 'Graphql::playground');
$routes->options('/graphql', static function () {
    return response()->setStatusCode(204);
});

// REST — path dipertahankan identik dengan backend Rust.
$routes->post('/api/upload', 'Api\Upload::uploadFile');
$routes->get('/api/update/(:segment)/(:segment)', 'Api\Updater::check/$1/$2');
$routes->get('/api/banners', 'Api\Banners::index');
$routes->get('/api/banners/(:segment)', 'Api\Banners::show/$1');
$routes->post('/api/banners', 'Api\Banners::create');
$routes->put('/api/banners/(:segment)', 'Api\Banners::update/$1');
$routes->delete('/api/banners/(:segment)', 'Api\Banners::delete/$1');
$routes->patch('/api/banners/(:segment)/toggle', 'Api\Banners::toggle/$1');
