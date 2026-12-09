import { Plus, CalendarFold, ClipboardCheck, SquarePen, Trash2} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import './home.css'
import Header from "../../components/HeaderAndSidebar/Header"
import Sidebar from "../../components/HeaderAndSidebar/Sidebar";
import { getTables, createTable, updateTable, deleteTable } from "../../services/tables";
import { canEditResource } from "../../utils/access";
import { getOpenOrders } from "../../services/orders";
import { getOpenReservations } from "../../services/reserves";
import { useNavigate } from "react-router-dom";
import Modal from 'react-modal'
import { getLoggedUser } from "../../services/auth";
import AlertModals from '../../components/SucessModals/AlertModals';
import { getCached, hasCached } from "../../services/cache";
import LoadingMessage from "../../components/LoadingMessage";

function Home() {
    const canEditHome = canEditResource('home');
    const [tablesList,setTablesList] = useState(() => getCached('tables:list') ?? []);
    const [isLoadingTables, setIsLoadingTables] = useState(() => !hasCached('tables:list'));
    const [orderList, setOrderList] = useState(() => {
        return getCached('orders:open') ?? [];
    });
    const [bookTableList, setBookTableList] = useState(() => getCached('reservations:open') ?? []);
    const [isLoadingOrders, setIsLoadingOrders] = useState(() => (
        !hasCached('orders:open') || !hasCached('reservations:open')
    ));
    const [expanded, setExpand] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);
    const orderSize = String(orderList.length);
    const bookSize = String(bookTableList.length);
    const orderLabel = orderList.length === 1 ? "comanda aberta" : "comandas abertas";
    const reservationLabel = bookTableList.length === 1 ? "reserva agendada" : "reservas agendadas";
    const navigate = useNavigate();
    const [editTableModalIsOpen, setEditTableModalIsOpen] = useState(false);
    const [createTableModalIsOpen, setCreateTableModalIsOpen] = useState(false);
    const [confirmDeleteModalIsOpen, setConfirmDeleteModalIsOpen] = useState(false);
    const [editTableStatus,setEditTableStatus] = useState(false);
    const [selectedTable, setSelectedTable] = useState(null);
    const [formError, setFormError] = useState("");
    const [successPhrase,setSuccessPhrase] = useState("");
    const [alertType,setAlertType] = useState('');
    const [alertModalIsOpen,setAlertModalIsOpen] = useState(false);

    const tablesListRef = useRef(null);
    const isDragging = useRef(false);
    const startX = useRef(0);
    const scrollLeftStart = useRef(0);
    const scrollTargetRef = useRef(0);
    const scrollAnimatingRef = useRef(false);

    const user = getLoggedUser();

    const modalCreateTableStyle = {
        overlay:{
            backgroundColor: '#191444be',
            position: 'fixed',
            zIndex: 100,
            inset: 0
        },
        content:{
            position: 'absolute',
            top: '50%',
            left:'50%',
            transform: 'translate(-50%,-50%)',
            bottom: 'auto',
            width: 'min(500px, calc(100vw - 72px))',
            padding: '20px',
            borderRadius: '16px',
            border: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
            backgroundColor: '#fff',
            display:'flex',
            flexDirection:'column',
            gap:'20px'
        }
    }

    function redirect(url){
        navigate(url);
    }

    function handleMouseDown(e){
        const el = tablesListRef.current;
        isDragging.current = true;
        el.classList.add('grabbing');
        startX.current = e.pageX - el.offsetLeft;
        scrollLeftStart.current = el.scrollLeft;
    }

    function handleMouseLeaveOrUp(){
        const el = tablesListRef.current;
        isDragging.current = false;
        el.classList.remove('grabbing');
    }

    function handleMouseMove(e){
        if (!isDragging.current) return;
        e.preventDefault();
        const el = tablesListRef.current;
        const x = e.pageX - el.offsetLeft;
        const walk = x - startX.current;
        el.scrollLeft = scrollLeftStart.current - walk;
    }

    function handleWheel(e){
        e.preventDefault();
        const el = tablesListRef.current;
        if (!el) return;

        const maxScroll = el.scrollWidth - el.clientWidth;

        // Acumula a posição alvo, mas clampa dentro dos limites reais de scroll
        scrollTargetRef.current += e.deltaY * 2;
        scrollTargetRef.current = Math.max(0, Math.min(maxScroll, scrollTargetRef.current));

        if (!scrollAnimatingRef.current) {
            scrollAnimatingRef.current = true;
            requestAnimationFrame(animateWheelScroll);
        }
    }

    function animateWheelScroll(){
        const el = tablesListRef.current;
        if (!el) {
            scrollAnimatingRef.current = false;
            return;
        }

        const current = el.scrollLeft;
        const target = scrollTargetRef.current;
        const diff = target - current;

        // Se chegou (ou passou quase) do target, para a animação
        if (Math.abs(diff) < 0.5) {
            el.scrollLeft = target;
            scrollAnimatingRef.current = false;
            return;
        }

        // Move suavemente em direção ao target (lerp)
        el.scrollLeft = current + diff * 0.25;

        requestAnimationFrame(animateWheelScroll);
    }

    async function refreshTables(){
        if (!hasCached('tables:list')) setIsLoadingTables(true);
        try{
            const tables = await getTables();
            setTablesList([...tables].sort((a, b) => Number(a.table_number) - Number(b.table_number)));
        } catch (error){
            console.error("Erro ao carregar mesas: ",error.message);
        } finally {
            setIsLoadingTables(false);
        }
    }

    useEffect(()=>{
        refreshTables();
    },[])

    useEffect(()=>{
        async function loadOrders(){
            try{
                const [orders, reserves] = await Promise.all([
                    getOpenOrders(),
                    getOpenReservations(),
                ]);
                setBookTableList(reserves);
                setOrderList(orders);
            } catch(error){
                console.error("Erro ao carregar comandas: ",error.message);
            } finally {
                setIsLoadingOrders(false);
            }
        }

        loadOrders();
    },[])

    async function handleCreateTable(e){
        e.preventDefault();
        setFormError("");
        setAlertType("");
        setSuccessPhrase("");
        const formData = new FormData(e.target);

        const max_quant = Number(formData.get('table_max'));

        if(max_quant >= 50){
            setFormError("A capacidade de pessoas na mesa ultrapassa os limites disponíveis.");
            setAlertType('error');
            setAlertModalIsOpen(true);
            return;
        }

        const payload = {
            table_number: Number(formData.get('table_number')),
            capacity: Number(formData.get('table_max')),
            status: "Livre",
            unitId: user.storeUnitId,
        };

        try{
            await createTable(payload);
            await refreshTables();
            setCreateTableModalIsOpen(false);
            setSuccessPhrase("Mesa criada com sucesso!");
            setAlertType('success');
            setAlertModalIsOpen(true);
            e.target.reset();
        } catch(error){
            console.error("Erro ao criar mesa: ", error);
            setFormError(error.message);
            setAlertType('error');
            setAlertModalIsOpen(true);
        }
    }

    async function handleUpdateTable(e){
        e.preventDefault();
        setFormError("");
        setAlertType("");
        setSuccessPhrase("");
        const formData = new FormData(e.target);
        const payload = {
            table_number: Number(formData.get('table_number')),
            capacity: Number(formData.get('table_max')),
        };

        try{
            await updateTable(selectedTable.id, payload);
            await refreshTables();
            setEditTableModalIsOpen(false);
            setEditTableStatus(false);
            setSuccessPhrase(`Mesa ${selectedTable.table_number} editada com sucesso!`);
            setAlertType('success');
            setAlertModalIsOpen(true);
        } catch(error){
            console.error("Erro ao atualizar mesa: ", error);
            setFormError(error.message);
            setAlertType('error');
            setAlertModalIsOpen(true);
        }
    }

    async function handleDeleteTable() {
        if (!selectedTable) return;
        setConfirmDeleteModalIsOpen(true);
        setEditTableModalIsOpen(false);
        }

    async function confirmDeleteTable() {
        setFormError("");
        setAlertType("");
        setSuccessPhrase("");
    try {
        await deleteTable(selectedTable.id);
        await refreshTables();
        setEditTableModalIsOpen(false);
        setEditTableStatus(false);
        setSelectedTable(null);
        setConfirmDeleteModalIsOpen(false);
        setSuccessPhrase(`Mesa ${selectedTable.table_number} deletada com sucesso!`);
        setAlertType('success');
        setAlertModalIsOpen(true);
    } catch (error) {
        console.error("Erro ao excluir mesa: ", error);
        setFormError(error.message);
        setAlertType('error');
        setConfirmDeleteModalIsOpen(false);
        setAlertModalIsOpen(true);
    }
    }


    return (
        <div className="home-page">
            <Header expanded={expanded} setExpand={setExpand} setHasInteracted={setHasInteracted} />
            <main>
                <Sidebar expanded={expanded} hasInteracted={hasInteracted} />
                <div id="principal-menu">
                    <div id="btn-group">
                        {canEditHome && <button onClick={()=>redirect('/order_ticket')} style={{ backgroundColor: '#3c57afff', color: 'white' }} className="principal-btn principal-btn-order">
                            <Plus color="white" className="home-action-icon home-order-icon" size={40}></Plus>
                            <h2>Abrir Comanda</h2>
                            <p>Selecione a mesa e os itens do cardápio para abrir uma comanda.</p>
                        </button>}
                        {canEditHome && <button onClick={()=>redirect('/open_all_tickets')} style={{ backgroundColor: '#f3b45c', color: 'black'}} className="principal-btn principal-btn-open">
                            <CalendarFold color="black" className="home-action-icon home-open-icon" size={30}></CalendarFold>
                            <h2>Comandas e Reservas Abertas</h2>
                            {isLoadingOrders ? (
                                <p><LoadingMessage>Carregando comandas e reservas...</LoadingMessage></p>
                            ) : orderList.length === 0 && bookTableList.length === 0 ? (
                                <p>Nenhuma comanda ou reserva aberta.</p>
                            ) : (
                                <p>{orderSize} {orderLabel} e {bookSize} {reservationLabel}.</p>
                            )}
                        </button>}
                        {canEditHome && <button onClick={()=>redirect('/book_table')} style={{ backgroundColor: '#7eb5f8', color: 'black' }} className="principal-btn principal-btn-reserve">
                            <ClipboardCheck color="black" className="home-action-icon home-reserve-icon" size={30}></ClipboardCheck>
                            <h2>Reservar Mesa</h2>
                            <p>Reservar uma mesa para um cliente.</p>
                        </button>}
                        {!canEditHome && (
                            <div className="principal-btn principal-btn-open" style={{ backgroundColor: '#f3b45c', color: 'black' }}>
                                <CalendarFold color="black" className="home-action-icon home-open-icon" size={30}></CalendarFold>
                                <h2>Comandas e Reservas Abertas</h2>
                                {isLoadingOrders ? (
                                    <p><LoadingMessage>Carregando comandas e reservas...</LoadingMessage></p>
                                ) : orderList.length === 0 && bookTableList.length === 0 ? (
                                    <p>Nenhuma comanda ou reserva aberta.</p>
                                ) : (
                                    <p>{orderSize} {orderLabel} e {bookSize} {reservationLabel}.</p>
                                )}
                            </div>
                        )}
                    </div>
                    <div id="tables-group">
                        {canEditHome ? (
                            <button className="home-tables-title home-tables-title-button" onClick={()=>setCreateTableModalIsOpen(true)}>
                                <b>Mesas da unidade</b>
                                <Plus size={26}></Plus>
                            </button>
                        ) : <h2 className="home-tables-title">Mesas da unidade</h2>}
                        <div
                            id="tables-list"
                            ref={tablesListRef}
                            onMouseDown={handleMouseDown}
                            onMouseLeave={handleMouseLeaveOrUp}
                            onMouseUp={handleMouseLeaveOrUp}
                            onMouseMove={handleMouseMove}
                            onWheel={handleWheel}
                        >
                            {isLoadingTables ? (
                                <p><LoadingMessage>Carregando mesas...</LoadingMessage></p>
                            ) : tablesList.length === 0 ? (
                                <div>
                                    <p>Nenhuma mesa foi criada.</p>
                                </div>
                            ) : (
                                tablesList.map((table)=>{
                                    const statusClass = table.status === "Reservado" || table.status === "Ocupado"
                                        ? "occupied"
                                        : table.status === "Livre"
                                            ? "free"
                                            : (table.table_number % 2 === 0 ? "blue" : "orange");
                                    const tableStatus = table.status === "Reservado" ? "Ocupado" : table.status;

                                    return (
                                        <button 
                                            onClick={()=>{
                                                setSelectedTable(table);
                                                setEditTableModalIsOpen(true);
                                                setEditTableStatus(false);
                                                setFormError("");
                                            }} 
                                            key={table.id} 
                                            className={`table-card ${statusClass}`}
                                        >
                                            <p><b>{String(table.table_number).padStart(2,"0")}</b></p>
                                            <p id="p-table-status"><b>{tableStatus}</b></p>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                    <Modal
                        isOpen={canEditHome && createTableModalIsOpen}
                        onRequestClose={() => setCreateTableModalIsOpen(false)}
                        contentLabel="Criar Nova Mesa"
                        shouldCloseOnOverlayClick={true}
                        style={modalCreateTableStyle}
                    >
                        <div style={{display:'flex',flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
                            <h2>Adicionar Nova Mesa</h2>
                            <button onClick={()=> setCreateTableModalIsOpen(false)} style={{fontSize:'30px'}}>&times;</button>
                        </div>
                        <form className="form-modal-table" onSubmit={handleCreateTable}>
                            <div className='fields'>
                                <label htmlFor='table_number'>Número da Mesa</label>
                                <input className="input-modal-table" type="number" name="table_number" placeholder="Digite o número da mesa..." required />
                            </div>
                            <div className='fields'>
                                <label htmlFor='table_max'>Capacidade da Mesa</label>
                                <input className="input-modal-table" type="number" name="table_max" placeholder="Digite a capacidade de pessoas da mesa..." required />
                            </div>
                            <button className='btn-modal-table' type='submit'>Salvar</button>
                        </form>
                    </Modal>
                    <Modal
                        isOpen={editTableModalIsOpen}
                        onRequestClose={() => setEditTableModalIsOpen(false)}
                        contentLabel="Editar Mesa"
                        shouldCloseOnOverlayClick={true}
                        style={modalCreateTableStyle}
                    >
                        {editTableStatus ? (
                                <div className="edit-table-field">
                                    <h2>Edite Mesa {selectedTable?.table_number}</h2>
                                    {canEditHome && <button onClick={()=>setEditTableStatus(!editTableStatus)}>Desabilitar Edição<SquarePen></SquarePen></button>}
                                    <button onClick={()=> setEditTableModalIsOpen(false)} style={{fontSize:'30px'}}>&times;</button>
                                </div>
                            ) : (
                                <div className="edit-table-field">
                                    <h2>Mesa {selectedTable?.table_number}</h2>
                                    {canEditHome && <button onClick={()=>setEditTableStatus(!editTableStatus)}>Habilitar Edição<SquarePen></SquarePen></button>}
                                    <button onClick={()=> setEditTableModalIsOpen(false)} style={{fontSize:'30px'}}>&times;</button>
                                </div>
                        )}
                        <form className="form-modal-table" onSubmit={canEditHome ? handleUpdateTable : (event) => event.preventDefault()}>
                            {editTableStatus ? (
                            <div className="container-fields">
                                <div className='fields'>
                                    <label htmlFor='table_number'>Número da Mesa</label>
                                    <input className="input-modal-table" type="number" name="table_number" defaultValue={selectedTable?.table_number} required />
                                </div>
                                <div className='fields'>
                                    <label htmlFor='table_max'>Capacidade da Mesa</label>
                                    <input className="input-modal-table" type="number" name="table_max" defaultValue={selectedTable?.capacity} required />
                                </div>
                                <div className="delete-modal-table">
                                    {canEditHome && (
                                        <>
                                        <button className='btn-modal-table' type='submit'>Salvar</button>
                                        <button className='delete-btn-modal-table' type='button' onClick={handleDeleteTable}><Trash2></Trash2></button>
                                        </>
                                    )}
                                </div>
                            </div>
                            ) : (
                            <div className="container-fields">
                                <div className='fields'>
                                    <label htmlFor='table_number'>Número da Mesa</label>
                                    <input readOnly className="input-modal-table" type="number" name="table_number" defaultValue={selectedTable?.table_number ?? ""} />
                                </div>
                                <div className='fields'>
                                    <label htmlFor='table_max'>Capacidade da Mesa</label>
                                    <input readOnly className="input-modal-table" type="number" name="table_max" defaultValue={selectedTable?.capacity ?? ""} />
                                </div>
                            </div>
                            )}
                            
                        </form>
                    </Modal>
                    <Modal
                        isOpen={confirmDeleteModalIsOpen}
                        onRequestClose={()=>setConfirmDeleteModalIsOpen(false)}
                        contentLabel="Confirmar Delete de Mesa"
                        shouldCloseOnOverlayClick={true}
                        style={modalCreateTableStyle}
                    >
                        <h2>Tem certeza que deseja excluir a Mesa {selectedTable?.table_number}?</h2>
                        <div id="container-delete-btn">
                            <button className='btn-modal-table' onClick={confirmDeleteTable}>Sim, tenho certeza</button>
                            <button className='btn-modal-table' onClick={()=>{setConfirmDeleteModalIsOpen(!confirmDeleteModalIsOpen); setEditTableModalIsOpen(true)}}>Não</button>
                        </div>
                    </Modal>
                    <AlertModals
                        phrase={successPhrase ? successPhrase : formError}
                        isOpen={alertModalIsOpen}
                        setIsOpen={setAlertModalIsOpen}
                        type={alertType}
                    ></AlertModals>
                </div>
            </main>
        </div>
    );
}

export default Home;