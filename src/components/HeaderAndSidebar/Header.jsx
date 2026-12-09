import { Menu, Bell, User, LogOut, User2Icon, Search, X} from "lucide-react"
import logo from '../../assets/Tambaki_Prototype.png'
import { useEffect, useRef, useState } from "react"
import './header.css'
import Modal from 'react-modal'
import React from 'react';
import { useNavigate } from "react-router-dom"
import {logout} from '../../services/auth'
import { getNotifications } from "../../services/notifications"
import { getAccessLevel, canViewPath } from "../../utils/access"
import { getMenu } from "../../services/menu"
import { getProducts } from "../../services/products"
import { getUsers } from "../../services/user"
import { getSuppliers } from "../../services/suppliers"
import { getOrders } from "../../services/orders"
import { getTables } from "../../services/tables"
import { getReservations } from "../../services/reserves"
import { getCosts, getFinancialProducts } from "../../services/costs"
import { getCached } from "../../services/cache"
import LoadingMessage from "../LoadingMessage";

function normalizeSearchText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase('pt-BR')
}

function createSearchResult(item, label, description, path) {
    return {
        id: `${path}-${item.id ?? label}`,
        label,
        description,
        path,
        searchText: normalizeSearchText(label),
    };
}

function Header({ expanded, setExpand,setHasInteracted }){

    const [userName, setUserName] = useState("");
    const isMaster = getAccessLevel() === "Master";
    const [searchQuery, setSearchQuery] = useState("");
    const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [searchStatus, setSearchStatus] = useState("idle");
    const [searchError, setSearchError] = useState("");
    const searchDataRef = useRef(null);
    const searchInputRef = useRef(null);
    const [notificationModalIsOpen, setNotificationModalIsOpen] = React.useState(false);
    const [userModalIsOpen, setUserModalIsOpen] = React.useState(false);
    const [notifications,setNotifications] = useState([]);
    const [preferences, setPreferences] = useState(() => {
    const sidebar_boolean = localStorage.getItem('sidebar_boolean');
        return sidebar_boolean ? JSON.parse(sidebar_boolean) : false;
    });
    const navigate = useNavigate();

     function redirect(url){
        navigate(url);
    }

     function updateSearchQuery(value) {
         setSearchQuery(value);
         setSearchResults([]);
         setSearchStatus(normalizeSearchText(value.trim()).length >= 1 ? "loading" : "idle");
         setSearchError("");
     }

     useEffect(() => {
         if (isMobileSearchOpen) searchInputRef.current?.focus();
     }, [isMobileSearchOpen]);

    useEffect(() => {
        setExpand(preferences);
    })

    async function handleGetNotifications(){
        try{
            const notify_item = await getNotifications();
            setNotifications(notify_item);
        }catch(error){
            console.error("Notificações não encontradas no sistema.", error);
        }
    }

    useEffect(()=>{
        if (isMaster) handleGetNotifications();
    },[isMaster])

    useEffect(() => {
        localStorage.setItem('sidebar_boolean', JSON.stringify(preferences));
        setExpand(preferences)
    }, [preferences,setExpand]);

    const notificationStyles = {
        overlay: {
            backgroundColor: 'transparent',
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
        },
        content: {
            position: 'absolute',
            top: '70px', 
            right: '80px',
            left: 'auto',
            bottom: 'auto',
            width: '320px',
            padding: '20px',
            borderRadius: '16px',
            border: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
            backgroundColor: '#fff',
        },
    };

    const userStyles = {
    overlay: {
        backgroundColor: 'transparent',
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
    },
    content: {
        position: 'absolute',
        top: '65px',
        right: '20px',
        left: 'auto',
        bottom: 'auto',
        width: '200px',
        borderRadius: '10px',
        border: 'none',
        boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
        backgroundColor: '#fff',
    },
};

    useEffect(() => {
        const account = JSON.parse(localStorage.getItem("account"));
        if (account?.name) {
            setUserName(account.name);
        }
    }, []);

    useEffect(() => {
        const query = normalizeSearchText(searchQuery.trim());
        if (query.length < 1) return undefined;

        let isCurrentSearch = true;
        const sources = [
            canViewPath('/menu') && {
                cacheKey: 'menu:list',
                load: getMenu,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    item.name,
                    item.description ?? item.category ?? 'Cardápio',
                    '/menu',
                )),
            },
            canViewPath('/stock') && {
                cacheKey: 'products:list',
                load: getProducts,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    item.name,
                    item.category ?? item.batch ?? 'Estoque',
                    '/stock',
                )),
            },
            canViewPath('/suppliers') && {
                cacheKey: 'suppliers:list',
                load: getSuppliers,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    item.trade_name || item.company_name,
                    item.company_name ?? item.email ?? 'Fornecedor',
                    '/suppliers',
                )),
            },
            canViewPath('/users') && {
                cacheKey: 'users:list',
                load: getUsers,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    item.name,
                    item.role ?? item.access_level ?? 'Usuário',
                    '/users',
                )),
            },
            canViewPath('/dashboard') && {
                cacheKey: 'costs:list',
                load: getCosts,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    item.name,
                    item.costCategory ?? item.costType ?? 'Custo',
                    '/dashboard',
                )),
            },
            canViewPath('/dashboard') && {
                cacheKey: 'costs:financial-products',
                load: getFinancialProducts,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    item.name,
                    item.category ?? 'Produto financeiro',
                    '/dashboard',
                )),
            },
            canViewPath('/home') && {
                cacheKey: 'tables:list',
                load: getTables,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    `Mesa ${item.table_number}`,
                    item.status ?? 'Mesa',
                    '/home',
                )),
            },
            canViewPath('/home') && {
                cacheKey: 'orders:list',
                load: getOrders,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    item.nameClient || `Comanda ${item.id}`,
                    `Comanda · ${item.status ?? ''}`,
                    '/home',
                )),
            },
            canViewPath('/home') && {
                cacheKey: 'reservations:list',
                load: getReservations,
                map: (items) => items.map((item) => createSearchResult(
                    item,
                    item.client_name || item.name || `Reserva ${item.id}`,
                    `Reserva · ${item.status ?? ''}`,
                    '/home',
                )),
            },
        ].filter(Boolean);

        const filterDatasets = (datasets) => {
            const seenResults = new Set();
            return datasets.flatMap(({ source, items }) => (
                Array.isArray(items) ? source.map(items) : []
            )).filter((result) => {
                if (!result.searchText.includes(query)) return false;

                const resultKey = `${result.path}-${result.searchText}`;
                if (seenResults.has(resultKey)) return false;
                seenResults.add(resultKey);
                return true;
            }).sort((first, second) => first.searchText.indexOf(query) - second.searchText.indexOf(query));
        };

        const cachedDatasets = sources.map((source) => ({
            source,
            items: getCached(source.cacheKey),
        })).filter(({ items }) => Array.isArray(items));
        if (cachedDatasets.length > 0) setSearchResults(filterDatasets(cachedDatasets));

        if (!searchDataRef.current) {
            searchDataRef.current = Promise.all(sources.map(async (source) => ({
                source,
                items: await source.load(),
            })));
        }

        const dataPromise = searchDataRef.current;
        async function search() {
            try {
                const datasets = await dataPromise;
                if (!isCurrentSearch) return;

                setSearchResults(filterDatasets(datasets));
                setSearchStatus("ready");
            } catch (error) {
                if (searchDataRef.current === dataPromise) searchDataRef.current = null;
                if (!isCurrentSearch) return;
                console.error("Erro ao pesquisar dados disponíveis.", error);
                setSearchError("Não foi possível carregar os resultados. Tente novamente.");
                setSearchStatus("error");
            }
        }
        search();

        return () => {
            isCurrentSearch = false;
        };
    }, [searchQuery]);


    function closeModalNotification() {
        setNotificationModalIsOpen(false);
    }

    function closeModalUser() {
        setUserModalIsOpen(false);
    }

    
    async function logOut(){
        try{
            await logout();
            window.location.href = '/';
        } catch(error){
            console.error("Erro ao fazer logout no servidor: ",error);
            localStorage.removeItem('accessToken');
            localStorage.removeItem('account');
            window.location.href = '/';
        }
    }

    return(
        <header className={`app-header${isMobileSearchOpen ? " is-mobile-search-open" : ""}`}>
            <div id="group-one">
                <button className="app-header-menu" onClick={() => {
                    const newValue = !expanded;
                    setExpand(newValue);
                    setPreferences(newValue);
                    setHasInteracted(true);
                }}>
                    <Menu color="#fff" className='icon-header' style={{width:'42px',height:'42px'}}></Menu>
                </button>
                <img style={{ width: '40px', height: '40px' }} src={logo} alt="" />
                <h1 style={{ fontSize: '20px' }}>Olá, {userName} </h1>
            </div>

            <div className={`app-header-search${isMobileSearchOpen ? " is-open" : ""}`}>
                <button
                    type="button"
                    className="app-header-search-toggle"
                    aria-label={isMobileSearchOpen ? "Fechar pesquisa" : "Abrir pesquisa"}
                    aria-expanded={isMobileSearchOpen}
                    onClick={() => {
                        if (isMobileSearchOpen) updateSearchQuery("");
                        setIsMobileSearchOpen(!isMobileSearchOpen);
                    }}
                >
                    {isMobileSearchOpen ? <X size={20} /> : <Search size={22} />}
                </button>
                <Search 
                    className="app-header-search-icon"
                    style={{ 
                    position: "absolute", 
                    left: "16px", 
                    top: "50%", 
                    transform: "translateY(-50%)", 
                    color: "#00000065" 
                    }} 
                    size={20} 
                />
                <input 
                    ref={searchInputRef}
                    type="search" 
                    placeholder="Buscar por pratos, bebidas, usuários..." 
                    value={searchQuery}
                    onChange={(event) => updateSearchQuery(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "Escape") {
                            updateSearchQuery("");
                            setIsMobileSearchOpen(false);
                        }
                        if (event.key === "Enter" && searchResults[0]) {
                            redirect(searchResults[0].path);
                            updateSearchQuery("");
                            setIsMobileSearchOpen(false);
                        }
                    }}
                    role="combobox"
                    aria-label="Pesquisar dados disponíveis"
                    aria-autocomplete="list"
                    aria-expanded={searchQuery.trim().length >= 1}
                    aria-controls="header-search-results"
                    style={{ 
                    backgroundColor: "#ffffffa9", 
                    fontSize: "16px", 
                    padding: "10px 20px", 
                    paddingLeft: "50px",
                    borderRadius: "50px", 
                    width: "100%" ,
                    }} 
                />
                {searchQuery.trim().length >= 1 && (
                    <div className="header-search-results" id="header-search-results">
                        {searchStatus === "loading" && <p className="header-search-message"><LoadingMessage>Pesquisando...</LoadingMessage></p>}
                        {searchStatus === "error" && <p className="header-search-message header-search-error">{searchError}</p>}
                        {searchStatus === "ready" && searchResults.length === 0 && (
                            <p className="header-search-message">Nenhum resultado encontrado.</p>
                        )}
                        {searchResults.length > 0 && (
                            <ul>
                                {searchResults.map((result, index) => (
                                    <li key={`${result.id}-${index}`}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                redirect(result.path);
                                                updateSearchQuery("");
                                                setIsMobileSearchOpen(false);
                                            }}
                                        >
                                            <span>{result.label}</span>
                                            <small>{result.description}</small>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
            <div id="group-two">
                {isMaster && <button onClick={()=>setNotificationModalIsOpen(true)}><Bell className='icon-header' color="#fff"></Bell></button>}
                <button onClick={()=>setUserModalIsOpen(true)}><User2Icon className='icon-header' color="#fff"></User2Icon></button>
            </div>
            <Modal
                isOpen={notificationModalIsOpen}
                onRequestClose={closeModalNotification}
                contentLabel="Notificações"
                style={notificationStyles}
                shouldCloseOnOverlayClick={true}
                id='modal-notification'
            >
                <h3 className="notif-title">Notificações</h3>
                <ul className="notif-list">
                    {notifications.length === 0 ? 
                    (<li className="notif-empty">Não há notificações por agora.</li>

                    ) : (
                        notifications.map((n) => {

                            const notifyColor = n.message.includes('vencer') ?
                                 'orange' : n.message.includes('acabou') ? 
                                 'red' : n.message.includes('acabando') ?
                                 'orange' : n.message.includes('vencido') ?
                                 'red' : ''

                            return(
                                <li key={n.id} className="notif-item">
                                    <span className="notif-dot" style={{ backgroundColor: n.color }}></span>
                                    <div className="notif-content">
                                        <p className="notif-header"> <spam style={{fontSize: 30,color:notifyColor}}>•</spam> {n.message}</p>
                                    </div>
                                </li>
                            )
                        })
                    )}
                </ul>
            </Modal>
            <Modal
                isOpen={userModalIsOpen}
                onRequestClose={closeModalUser}
                contentLabel="Modal Usuário"
                style={userStyles}
                shouldCloseOnOverlayClick={true}
                id='modal-user-profile'
            >
                <ul style={{}} className="user-menu">
                    <li>
                        <button className="btn-user-modal" onClick={()=>redirect('/configuration')}><User color='black'></User>Perfil e Configurações</button>
                    </li>
                    <li>
                        <button className="btn-user-modal" style={{color:'red'}} onClick={logOut}><LogOut color='red'></LogOut>Sair</button>
                    </li>
                </ul>
            </Modal>
        </header>
    );
}

export default Header;