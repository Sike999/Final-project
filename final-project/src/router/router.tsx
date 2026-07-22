import { createBrowserRouter } from "react-router-dom";
import RootLayout from "../components/layout/RootLayout";
import Main from '../pages/Main'
import NotFoundPage from "../pages/NotFoundPage";
import Profile from "../pages/Profile";
import Artist from "../pages/Artist";
import AddAlbumModal from "../components/modals/AddAlbumModal";
import AddTrackModal from "../components/modals/AddTrackModal";
import Portal from "../components/Portal";
import { requireRole } from "./requireRole";
import Favourites from "../pages/Favourites";
import AlbumPage from "../pages/AlbumPage";
import Sync from "../pages/Sync";
import ProtectedRoute from "../components/layout/ProtectedRoute";

export const router = createBrowserRouter([
    
    {
        path: '/',
        element: <RootLayout />,
        children: [
        {
            index: true,
            element: (
                <Main />
            )
        },
        {
            path:'login',
            element: (
                <Main />
            )
        },
        {
            path:'register',
            element: (
                <Main />
            )
        },
        {
            element: <ProtectedRoute />,
            children: [
                {
            path:'profile',
            element: (
                <Profile />
            ),
            children: [
                { path: 'addTrack', loader: requireRole(['artist']), element: <Portal onClose={() => {}}> <AddTrackModal /> </Portal> },
                { path: 'addAlbum', element: <Portal onClose={() => {}}> <AddAlbumModal /> </Portal> },
            ],
        },
        {
            path: 'artist',
            children:
            [{
                index:true,
                element: (
                    <NotFoundPage />
                )
            },
            {
                path:':artistId',
                element:(
                    <Artist />
                )
            }]
        },
        {
            path: 'albums',
            children: 
            [{
                index:true,
                element: (
                    <NotFoundPage />
                )
            },
            {
                path:':albumId',
                element:(
                    <AlbumPage />
                )
            }]
        },
        {
            path:'favourites',
            element: (
                <Favourites />
            )
        },
        {
            path:'sync',
            element: (
                <Sync />
            )
        }
            ]
        },
        ],},
        {
            path: '*',
            element: <NotFoundPage />
        }
])