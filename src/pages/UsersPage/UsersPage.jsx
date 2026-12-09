import { useEffect, useRef, useState } from "react";
import Header from "../../components/HeaderAndSidebar/Header";
import Sidebar from "../../components/HeaderAndSidebar/Sidebar";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Funnel, Plus, SquarePen, Trash, X } from "lucide-react";
import './users_page.css';
import Modal from 'react-modal';
import { uploadFile, deleteFile } from "../../services/upload";
import { getUsers, createUsers, editUsers, deleteUsers, getUserEnums } from "../../services/user";
import FiltersModal from "../../components/FiltersModal/FiltersModal";
import { getLoggedUser } from "../../services/auth";
import AlertModals from "../../components/SucessModals/AlertModals";
import { getCached, hasCached } from "../../services/cache";
import { formatBrazilianPhone } from "../../utils/phoneUtils";
import Pagination from "../../components/Pagination/Pagination";
import LoadingMessage from "../../components/LoadingMessage";

const USERS_PER_PAGE = 8;

function UsersPage(){

    const [expanded, setExpand] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);
    const navigate = useNavigate();
    const [formError, setFormError] = useState('');
    const [formSuccess, setFormSuccess] = useState('');
    const [alertType, setAlertType] = useState('');
    const [alertModalIsOpen, setAlertModalIsOpen] = useState(false);
    const [documentUrl, setDocumentUrl] = useState('');
    const [fileName, setFileName] = useState('Nenhum arquivo selecionado.');
    const [newDocumentUrlUser, setNewDocumentUrlUser] = useState(fileName);

    const [allUsers, setAllUsers] = useState(() => getCached('users:list') ?? []);
    const [isLoadingUsers, setIsLoadingUsers] = useState(() => !hasCached('users:list'));
    const user = getLoggedUser();
    const [search, setSearch] = useState('');

    const [usersEnums, setUsersEnums] = useState(() => getCached('users:enums') ?? {
        access_level: [],
        employ_type: [],
        shift: [],
    });

    const inputValues = [
        { label: 'Nome Completo', model: 'input', type: 'text', name: 'name_add_user', placeholder: 'Digite um nome...', placeholderEdit: 'name', schema: 'name' },
        { label: 'CPF', model: 'input', type: 'text', name: 'cpf_add_user', placeholder: 'Exemplo.: 11122233344...', placeholderEdit: 'cpf', schema: 'cpf' },
        { label: 'Email', model: 'input', type: 'email', name: 'email_add_user', placeholder: 'Digite um email...', placeholderEdit: 'email', schema: 'email' },
        { label: 'Telefone', model: 'input', type: 'tel', name: 'phone_add_user', placeholder: 'Exemplo.: (11) 99887-6655', placeholderEdit: 'phone', schema: 'phone' },
        { label: 'Senha', model: 'input', type: 'password', name: 'pass_add_user', readOnly: true, placeholder: 'Digite uma senha...', placeholderEdit: 'password', isPassword: true, schema: 'password' },
        { label: 'Cargo', model: 'input', type: 'text', name: 'role_add_user', placeholderEdit: 'role', schema: 'role' },
        { label: 'Nível de Acesso', model: 'select', name: 'access_level_add_user', placeholderEdit: 'access_level', user_enum: usersEnums.access_level, enum: true, schema: 'access_level' },
        { label: 'Modelo de Contrato', model: 'select', name: 'employ_add_user', placeholderEdit: 'employ_type', user_enum: usersEnums.employ_type, enum: true, schema: 'employ_type' },
        { label: 'Horário', model: 'select', name: 'shift_add_user', placeholderEdit: 'shift', user_enum: usersEnums.shift, enum: true, schema: 'shift' },
        { label: 'Data de Contratação', model: 'input', type: 'date', name: 'date_add_user', placeholderEdit: 'hire_date', schema: 'hire_date' },
        { label: 'Carga Horária', model: 'input', type: 'number', name: 'hours_add_user', placeholder: 'Exemplo.: 8', placeholderEdit: 'weekly_hours', schema: 'weekly_hours' },
        { label: 'Salário', model: 'input', type: 'number', name: 'salary_add_user', placeholder: 'Exemplo.: 2750.60', placeholderEdit: 'salary', step: '0.01', schema: 'salary' },
        { label: 'Banco', model: 'input', type: 'text', name: 'bank_add_user', placeholder: 'Exemplo.: Bradesco...', placeholderEdit: 'bankName', schema: 'bankName' },
    ];

    // modais
    const [createUserModalIsOpen, setCreateUserModalIsOpen] = useState(false);
    const [editUserModalIsOpen, setEditUserModalIsOpen] = useState(false);
    const [enableEditMode, setEnableEditMode] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    const filtersTitle = ["Nível de Acesso", "Modelo de Contrato", "Horário de Trabalho"];
    
    const filtersData = {
        "Nível de Acesso": usersEnums.access_level || [],
        "Modelo de Contrato": usersEnums.employ_type || [],
        "Horário de Trabalho": usersEnums.shift || [],
    };

    const [selectedModalFilters, setSelectedModalFilters] = useState({
        "Nível de Acesso": null,
        "Modelo de Contrato": null,
        "Horário de Trabalho": null
    });
    const [currentPage, setCurrentPage] = useState(1);

    const filteredUsers = allUsers.filter((user) => {
        if (search.trim() !== '') {
            const term = search.toLowerCase();
            const matchesName = user.name?.toLowerCase().includes(term);
            const matchesEmail = user.email?.toLowerCase().includes(term);
            const matchesRole = user.role?.toLowerCase().includes(term);

            if (!matchesName && !matchesEmail && !matchesRole) {
                return false;
            }
        }

        if (selectedModalFilters["Nível de Acesso"]) {
            const userAccess = user.access_level || user.accessLevel;
            if (userAccess !== selectedModalFilters["Nível de Acesso"]) {
                return false;
            }
        }

        if (selectedModalFilters["Modelo de Contrato"]) {
            const userEmploy = user.employ_type || user.employType;
            if (userEmploy !== selectedModalFilters["Modelo de Contrato"]) {
                return false;
            }
        }

        if (selectedModalFilters["Horário de Trabalho"]) {
            if (user.shift !== selectedModalFilters["Horário de Trabalho"]) {
                return false;
            }
        }

        return true;
    });
    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE));
    const displayedPage = Math.min(currentPage, totalPages);
    const paginatedUsers = filteredUsers.slice(
        (displayedPage - 1) * USERS_PER_PAGE,
        displayedPage * USERS_PER_PAGE,
    );

    useEffect(() => {
        async function get_enums() {
            try {
                const enums_users = await getUserEnums();
                setUsersEnums(enums_users || {});
            } catch (error) {
                console.error("Erro ao carregar os dados dos formularios.", error);
            }
        }

        get_enums();
    }, []);

    const [filterModalIsOpen, setModalFilterIsOpen] = useState(false);

    const modalStyle = {
        overlay: {
            backgroundColor: '#191444be',
            position: 'fixed',
            zIndex: 100,
            inset: 0
        },
        content: {
            position: 'absolute',
            overflowY: 'auto',
            maxHeight: '80vh',
            scrollbarWidth: 'none',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%,-50%)',
            bottom: 'auto',
            width: '65%',
            padding: '20px',
            borderRadius: '16px',
            border: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
            backgroundColor: '#fff',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
        }
    };

    const fileRef = useRef(null);

    function handleButtonFile(){
        fileRef.current?.click();
    }

    async function handleFileClick(event) {
        const file = event.target.files[0];

        if(!file){
            setFileName('Nenhum arquivo selecionado.');
            return;
        }

        setFileName(file.name);

        try {
            const url = await uploadFile(file);
            setDocumentUrl(url);
            setNewDocumentUrlUser(url);
        } catch (error) {
            console.error("Erro ao enviar arquivo: ", error);
            setFormError('Não foi possível enviar o arquivo.');
        }
    }

    async function handleRemoveFile() {
        try {
            if (documentUrl) {
                await deleteFile(documentUrl);
            }
        } catch (error) {
            console.error("Erro ao remover o arquivo do servidor: ", error);
        } finally {
            setFileName('Nenhum arquivo selecionado.');
            setDocumentUrl('');
            setFormError('');

            if (fileRef.current) {
                fileRef.current.value = '';
            }
        }
    }

    async function handleGetUsers() {
        if (!hasCached('users:list')) setIsLoadingUsers(true);
        try{
            const users = await getUsers();
            setAllUsers(users || []);
        } catch (error){
            console.error("Erro ao carregar usuários.", error);
        } finally {
            setIsLoadingUsers(false);
        }
    }

    function parseNumberOrFallback(formData, fieldName, fallback) {
        if (!formData.has(fieldName)) return fallback;
        const raw = formData.get(fieldName);
        if (raw === '' || raw === null) return fallback;
        const parsed = parseInt(raw);
        return isNaN(parsed) ? fallback : parsed;
    }

    async function handleCreateUser(e) {
        e.preventDefault();
        setFormError('');
        setFormSuccess('');
        setAlertType('');
        const formData = new FormData(e.target);
        const payload = {
            name: String(formData.get('name_add_user')),
            cpf: String(formData.get('cpf_add_user')),
            email: String(formData.get('email_add_user')),
            phone: String(formData.get('phone_add_user')).replace(/\D/g, ''),
            password: String(formData.get('pass_add_user')),
            role: String(formData.get('role_add_user')),
            access_level: formData.get('access_level_add_user') || usersEnums.access_level[0],
            employ_type: formData.get('employ_add_user') || usersEnums.employ_type[0],
            shift: formData.get('shift_add_user') || usersEnums.shift[0],
            hire_date: new Date(formData.get('date_add_user')).toISOString(),
            weekly_hours: parseInt(formData.get('hours_add_user')),
            salary: parseFloat(formData.get('salary_add_user')),
            bankName: String(formData.get('bank_add_user')),
            active: true,
            employe_document: documentUrl,
            storeUnitId: user?.storeUnitId
        };

        try{
            await createUsers(payload);
            await handleGetUsers();
            setCurrentPage(1);
            setFormSuccess("Funcionário criado com sucesso!");
            setCreateUserModalIsOpen(false);
            setAlertType('success');
            setAlertModalIsOpen(true);
            e.target.reset();
        } catch(error){
            console.error(error.message);
            setFormError(error.message);
            setAlertType('error');
            setAlertModalIsOpen(true);
        }
    }

    async function handleEditUser(e) {
        e.preventDefault();
        setFormError('');
        setFormSuccess('');
        setAlertType('');
        const formData = new FormData(e.target);
        const payload = {
            name: String(formData.get('name_add_user')) || selectedUser.name,
            cpf: String(formData.get('cpf_add_user')) || selectedUser.cpf,
            email: String(formData.get('email_add_user')) || selectedUser.email,
            phone: String(formData.get('phone_add_user')).replace(/\D/g, '') || selectedUser.phone,
            password: String(formData.get('pass_add_user')) || selectedUser.password,
            role: formData.get('role_add_user') || selectedUser.role,
            access_level: formData.get('access_level_add_user') || selectedUser.access_level,
            employ_type: formData.get('employ_add_user') || selectedUser.employ_type,
            shift: formData.get('shift_add_user') || selectedUser.shift,
            hire_date: formData.get('date_add_user') ? new Date(formData.get('date_add_user')).toISOString() : selectedUser.hire_date,
            weekly_hours: parseInt(formData.get('hours_add_user')) || selectedUser.weekly_hours,
            salary: parseNumberOrFallback(formData, 'salary_add_user', selectedUser.salary),
            bankName: String(formData.get('bank_add_user')) || selectedUser.bankName,
            active: true,
            employe_document: documentUrl || newDocumentUrlUser || selectedUser.employe_document,
            storeUnitId: user?.storeUnitId
        };

        try{
            await editUsers(payload, selectedUser.id);
            await handleGetUsers();
            setEditUserModalIsOpen(false);
            setEnableEditMode(false);
            setFormSuccess(`Funcionário(a) ${selectedUser.name} editado com sucesso!`);
            setAlertType('success');
            setAlertModalIsOpen(true);
            setSelectedUser(null);
            e.target.reset();
        } catch(error){
            console.error(error.message);
            setFormError(error.message);
            setAlertType('error');
            setAlertModalIsOpen(true);
        }
    }

    async function handleDeleteUser(){
        setFormError('');
        setFormSuccess('');
        setAlertType('');
        try {
            await deleteUsers(selectedUser.id);
            await handleGetUsers();
            setEditUserModalIsOpen(false);
            setEnableEditMode(false);
            setAlertType('success');
            setFormSuccess(`${selectedUser.name} deletado com sucesso!`);
            setAlertModalIsOpen(true);
            setSelectedUser(null);
        } catch (error) {
            setFormError(error.message);
            setAlertType('error');
            setAlertModalIsOpen(true);
        }
    }

    useEffect(() => {
        handleGetUsers();
    }, []);

    useEffect(() => {
        if (editUserModalIsOpen && selectedUser) {
            setNewDocumentUrlUser(selectedUser.employe_document);
        }
    }, [editUserModalIsOpen, selectedUser]);

    return(
        <>
            <Header expanded={expanded} setExpand={setExpand} setHasInteracted={setHasInteracted}></Header>
            <main>
                <Sidebar expanded={expanded} hasInteracted={hasInteracted}></Sidebar>
                <div className="principal-menu-users">
                    <div className="top-container-users">
                        <div className="container users-header-row">
                            <div className="users-title-group" style={{display:'flex',flexDirection:'row',gap: 15,alignItems:'center'}}>
                                <button className="btn-back-base" onClick={()=>navigate(-1)}><ChevronLeft/></button>
                                <h1>Usuários</h1>
                            </div>
                            <div className="users-actions-group" style={{display:'flex',flexDirection:'row',alignItems:'center',gap:15}}>
                                <button
                                    onClick={()=>setCreateUserModalIsOpen(!createUserModalIsOpen)}
                                    className='btn-plus-item orange'
                                    aria-label="Adicionar Usuário"
                                >
                                    <span className="btn-label-desktop">Adicionar Usuário</span>
                                    <Plus/>
                                </button>
                                <button
                                    onClick={()=>setModalFilterIsOpen(!filterModalIsOpen)}
                                    className="btn-funnel-base btn-plus-item filter"
                                    aria-label="Filtrar"
                                >
                                    <span className="btn-label-desktop">Filtrar</span>
                                    <Funnel size={20}/>
                                </button>
                            </div>
                        </div>
                        <p className="users-subtitle" style={{ color: '#777171ff' }}>Localize seus usuários e edite informações</p>
                    </div>
                    <div className="container-users">
                        <table className="table">
                            <thead className="thead-style tr-th-group">
                                <tr>
                                    <th className='users-colors'>NOME</th>
                                    <th className='users-colors'>CARGO</th>
                                    <th className='users-colors'>EMAIL</th>
                                    <th className='users-colors'>TELEFONE</th>
                                    <th className='users-colors'>NÍVEL DE ACESSO</th>
                                    <th className='users-colors'>INFORMAÇÕES</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoadingUsers ? (
                                    <tr>
                                        <td colSpan="6" style={{ textAlign: 'center' }}>
                                            <p><LoadingMessage>Carregando usuários...</LoadingMessage></p>
                                        </td>
                                    </tr>
                                ) : filteredUsers.length !== 0 ? 
                                    paginatedUsers.map((employees, index) => (
                                        <tr className="tr-th-group" key={index}>
                                            <td>{employees.name}</td>
                                            <td>{employees.role}</td>
                                            <td>{employees.email}</td>
                                            <td>{formatBrazilianPhone(employees.phone)}</td>
                                            <td>{employees.access_level}</td>
                                            <td>
                                                <button onClick={() => {
                                                    setEditUserModalIsOpen(true);
                                                    setSelectedUser(employees);
                                                }} className="see-more-users">Ver mais</button>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan="6" style={{ textAlign: 'center' }}>
                                                <p>Nenhum usuário encontrado.</p>
                                            </td>
                                        </tr>
                                    )
                                }
                            </tbody>
                        </table>
                    </div>
                    <Pagination
                        currentPage={displayedPage}
                        totalPages={totalPages}
                        totalItems={filteredUsers.length}
                        pageSize={USERS_PER_PAGE}
                        onPageChange={setCurrentPage}
                    />
                </div>

                <Modal
                    isOpen={createUserModalIsOpen}
                    onRequestClose={()=>setCreateUserModalIsOpen(false)}
                    contentLabel="Criar Usuário"
                    shouldCloseOnOverlayClick={true}
                    style={modalStyle}
                >
                    <div className="top-container">
                        <div className="group-one-top-container">
                            <h2>Adicionar Funcionário</h2>
                            <button onClick={()=>setCreateUserModalIsOpen(false)}>&times;</button>
                        </div>
                        <p style={{fontSize: 15, color: '#777171ff'}}>Adicione funcionários e ou usuários à sua unidade.</p>
                    </div>
                    <form onSubmit={handleCreateUser}>
                        <div className="container-form">
                            {inputValues.map((item, index) => (
                                item.model === 'input' ? (
                                    <div key={index} className="fields">
                                        <label>{item.label}</label>
                                        <input
                                            step={item.step}
                                            className="input-select-model"
                                            name={item.name}
                                            type={item.type}
                                            placeholder={item.placeholder}
                                            maxLength={item.schema === 'phone' ? 15 : undefined}
                                            inputMode={item.schema === 'phone' ? 'tel' : undefined}
                                            onChange={item.schema === 'phone'
                                                ? (event) => { event.target.value = formatBrazilianPhone(event.target.value); }
                                                : undefined}
                                        />
                                    </div>
                                ) : (
                                    <div key={index} className="fields">
                                        <label>{item.label}</label>
                                        <select className="input-select-model" name={item.name}>
                                            {item.enum ? 
                                                item.user_enum?.filter((u_enum) => !(
                                                    item.schema === 'access_level' &&
                                                    user?.access_level === 'Senior' &&
                                                    u_enum === 'Master'
                                                )).map((u_enum, i) => (
                                                    <option value={u_enum} key={i}>{u_enum.replaceAll('_', ' ')}</option>
                                                )) : null
                                            }
                                        </select>
                                    </div>
                                )
                            ))}

                            <div className="fields">
                                <label>Contrato de Trabalho</label>
                                <button type="button" onClick={handleButtonFile} className="btn-modal-file-users">
                                    <input hidden onChange={handleFileClick} ref={fileRef} type="file" />
                                    <p>Adicionar arquivo</p>
                                </button>
                                <div className='file_name_style'>
                                    <p style={{fontSize: 14, whiteSpace: 'nowrap'}}>{fileName}</p>
                                    {fileName === "Nenhum arquivo selecionado." ? "" : (
                                        <button type="button" onClick={handleRemoveFile}>
                                            <X color={'#3553b5'} size={15}/>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                        <button className="btn-modal-submit" type="submit">Salvar</button>
                    </form>
                </Modal>

                <Modal
                    isOpen={editUserModalIsOpen}
                    onRequestClose={() => {
                        setEditUserModalIsOpen(false);
                        setEnableEditMode(false);
                    }}
                    contentLabel="Editar Usuário"
                    shouldCloseOnOverlayClick={true}
                    style={modalStyle}
                >
                    {(() => {
                        const principal_edit_text = enableEditMode ? `Edite ${selectedUser?.name}` : `${selectedUser?.name}`;
                        const enable_edit_text = enableEditMode ? `Desabilitar Edição` : `Habilitar Edição`;
                        const subtitle_edit_text = enableEditMode ? `Edite os dados de ${selectedUser?.name}` : "";

                        return (
                            <>
                                <div className="top-container">
                                    <div className="group-one-top-container">
                                        <h2>{principal_edit_text}</h2>
                                        <button
                                            type="button"
                                            onClick={() => setEnableEditMode(!enableEditMode)}
                                            style={{display:'flex', flexDirection:'row', alignItems:'center', gap:'10px', fontSize:'18px'}}
                                        >
                                            {enable_edit_text}<SquarePen/>
                                        </button>
                                        <button onClick={() => {
                                            setEditUserModalIsOpen(false);
                                            setEnableEditMode(false);
                                        }}>&times;</button>
                                    </div>
                                    <p style={{fontSize: 15, color: '#777171ff'}}>{subtitle_edit_text}</p>
                                </div>
                                <form onSubmit={handleEditUser}>
                                    <div className="container-form">
                                        {inputValues.map((item, index) => (
                                            item.type === 'date' ? (
                                                <div key={index} className="fields">
                                                    <label>{item.label}</label>
                                                    <input
                                                        defaultValue={
                                                            selectedUser?.[item.schema]
                                                                ? new Date(selectedUser[item.schema]).toISOString().split('T')[0]
                                                                : ''
                                                        }
                                                        readOnly={!enableEditMode}
                                                        className="input-select-model"
                                                        name={item.name}
                                                        type={item.type}
                                                        placeholder={item.isPassword ? '••••••••' : selectedUser?.[item.placeholderEdit]}
                                                    />
                                                </div>
                                            ) : item.model === 'input' ? (
                                                <div key={index} className="fields">
                                                    <label>{item.label}</label>
                                                    <input
                                                        step={item.step}
                                                        readOnly={!enableEditMode}
                                                        className="input-select-model"
                                                        name={item.name}
                                                        type={item.type}
                                                        defaultValue={item.schema === 'phone' ? formatBrazilianPhone(selectedUser?.phone) : undefined}
                                                        placeholder={item.isPassword ? '••••••••' : selectedUser?.[item.placeholderEdit]}
                                                        maxLength={item.schema === 'phone' ? 15 : undefined}
                                                        inputMode={item.schema === 'phone' ? 'tel' : undefined}
                                                        onChange={item.schema === 'phone'
                                                            ? (event) => { event.target.value = formatBrazilianPhone(event.target.value); }
                                                            : undefined}
                                                    />
                                                </div>
                                            ) : (
                                                <div key={index} className="fields">
                                                    <label>{item.label}</label>
                                                    <select
                                                        className="input-select-model"
                                                        name={item.name}
                                                        defaultValue={selectedUser?.[item.schema]}
                                                        disabled={
                                                            !enableEditMode ||
                                                            (item.schema === 'access_level' &&
                                                                user?.access_level === 'Senior' &&
                                                                selectedUser?.access_level === 'Master')
                                                        }
                                                    >
                                                        {item.enum ? 
                                                            item.user_enum?.filter((u_enum) => !(
                                                                item.schema === 'access_level' &&
                                                                user?.access_level === 'Senior' &&
                                                                selectedUser?.access_level !== 'Master' &&
                                                                u_enum === 'Master'
                                                            )).map((u_enum, i) => (
                                                                <option value={u_enum} key={i}>{u_enum.replaceAll('_', ' ')}</option>
                                                            )) : null
                                                        }
                                                    </select>
                                                </div>
                                            )
                                        ))}

                                        <div className="fields">
                                            <label>Contrato de Trabalho</label>
                                            <button
                                                type="button"
                                                onClick={enableEditMode ? handleButtonFile : () => {
                                                    if (selectedUser?.employe_document) {
                                                        window.open(selectedUser.employe_document, '_blank', 'noopener,noreferrer');
                                                    } else {
                                                        setFormError('Nenhum arquivo cadastrado para esse funcionário.');
                                                        setAlertType('error');
                                                        setAlertModalIsOpen(true);
                                                    }
                                                }}
                                                className="btn-modal-file-users"
                                            >
                                                <p>{enableEditMode ? "Adicionar arquivo" : "Ver arquivo"}</p>
                                                {enableEditMode && (
                                                    <input hidden type="file" ref={fileRef} onChange={handleFileClick}/>
                                                )}
                                            </button>
                                            <div className='file_name_style'>
                                                <p style={{fontSize: 14, whiteSpace: 'nowrap'}}>{newDocumentUrlUser ? newDocumentUrlUser.split('/').pop() : fileName}</p>
                                                {newDocumentUrlUser && enableEditMode && (
                                                    <button type="button" onClick={() => setNewDocumentUrlUser(null)}>
                                                        <X color={'#3553b5'} size={15}/>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    {enableEditMode && (
                                        <div style={{display:'flex', flexDirection:'row', gap:'15px', marginTop:'15px'}}>
                                            <button className="btn-modal-submit" type="submit">Salvar alterações</button>
                                            <button
                                                type="button"
                                                onClick={handleDeleteUser}
                                                className="btn-modal-submit"
                                                style={{backgroundColor:'#d95064', display:'flex', alignItems:'center', gap:'8px'}}
                                            >
                                                Excluir <Trash size={18}/>
                                            </button>
                                        </div>
                                    )}
                                </form>
                            </>
                        );
                    })()}
                </Modal>

                <FiltersModal
                    isOpen={filterModalIsOpen}
                    setIsOpen={setModalFilterIsOpen}
                    filtersTitle={filtersTitle}
                    filtersData={filtersData}
                    selectedFilters={selectedModalFilters}
                    setSelectedFilters={setSelectedModalFilters}
                />
            </main>
            <AlertModals
                phrase={formSuccess || formError}
                isOpen={alertModalIsOpen}
                setIsOpen={setAlertModalIsOpen}
                type={alertType}
            />
        </>
    );
}

export default UsersPage;