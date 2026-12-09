import { useEffect, useRef, useState } from "react";
import Header from "../../components/HeaderAndSidebar/Header";
import Sidebar from "../../components/HeaderAndSidebar/Sidebar";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Funnel, Plus, SquarePen, Trash, X } from "lucide-react";
import { getSuppliers, getSuppliersEnums, createSuppliers, editSuppliers, deleteSuppliers } from "../../services/suppliers";
import './suppliers.css';
import Modal from 'react-modal';
import React from 'react';
import FiltersModal from "../../components/FiltersModal/FiltersModal";
import AlertModals from "../../components/SucessModals/AlertModals";
import { uploadFile } from "../../services/upload";
import { getCached, hasCached } from "../../services/cache";
import { formatBrazilianPhone } from "../../utils/phoneUtils";
import Pagination from "../../components/Pagination/Pagination";
import LoadingMessage from "../../components/LoadingMessage";

const SUPPLIERS_PER_PAGE = 8;

function Suppliers(){

    const [expanded, setExpand] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);
    const navigate = useNavigate();
    const [formError, setFormError] = useState('');
    const [formSuccess, setFormSuccess] = useState('');
    const [alertType, setAlertType] = useState('');
    const [alertModalIsOpen, setAlertModalIsOpen] = useState(false);

    const [allSuppliers, setAllSuppliers] = useState(() => getCached('suppliers:list') ?? []);
    const [isLoadingSuppliers, setIsLoadingSuppliers] = useState(() => !hasCached('suppliers:list'));

    const [suppliersEnums, setSuppliersEnums] = useState(() => getCached('suppliers:enums') ?? {
        category: [],
        lead_time_days: []
    });

    const inputValues = [
        {label: 'Razão Social', model: 'input', type: 'text', name: 'company_name_add_supplier', placeholder: 'Digite o nome comercial...', field: 'company_name'},
        {label: 'Nome Fantasia', model: 'input', type: 'text', name: 'trade_name_add_supplier', placeholder: 'Digite o nome fantasia...', field: 'trade_name'},
        {label: 'CNPJ', model: 'input', type: 'text', name: 'cnpj_add_supplier', placeholder: 'Digite o CNPJ...', field: 'cnpj'},
        {label: 'Endereço', model: 'input', type: 'text', name: 'adress_add_supplier', placeholder: 'Exemplo: Av. Paulista, 26, Paulista...', field: 'adress'},
        {label: 'Nome do Responsável', model: 'input', type: 'text', name: 'resposible_name_add_supplier', placeholder: 'Digite o nome do responsável...', field: 'resposible_name'},
        {label: 'Email', model: 'input', type: 'email', name: 'email_add_supplier', placeholder: 'Exemplo.: saborecia@gmail.com', field: 'email'},
        {label: 'Telefone', model: 'input', type: 'tel', name: 'phone_add_supplier', placeholder: 'Exemplo.: (11) 98765-4321', field: 'phone'},
        {label: 'Prazo de Entrega', model: 'select', name: 'lead_time_days_add_supplier', field: 'lead_time_days'},
        {label: 'Contrato de Trabalho', model: 'input', type: 'file', name: 'url_add_supplier'},
        {label: 'Categorias', model: 'input', type: 'text', list: true, name: 'categories_add_supplier', placeholder: 'Selecione categorias...', field: 'category'},
    ];

    const [createSupModalIsOpen, setCreateSupModalIsOpen] = useState(false);
    const [editSupModalIsOpen, setEditSupModalIsOpen] = useState(false);
    const [enableEditMode, setEnableEditMode] = useState(false);
    const [selectedSupplier, setSelectedSupplier] = useState(null);
    const [editFormData, setEditFormData] = useState({});

    const [selectCategoriesForSupplier, setSelectCategoriesForSupplier] = useState([]);
    const [filterModalIsOpen, setModalFilterIsOpen] = useState(false);

    useEffect(() => {
        if (selectedSupplier) {
            setEditFormData({ ...selectedSupplier });
            setDocumentUrl(selectedSupplier.url_document || '');
            if (selectedSupplier.url_document) {
                const nameFromUrl = selectedSupplier.url_document.split('/').pop() || 'Arquivo anexado';
                setFileName(nameFromUrl);
            } else {
                setFileName('Nenhum arquivo selecionado.');
            }

            const rawCat = selectedSupplier.category;
            if (Array.isArray(rawCat)) {
                setSelectCategoriesForSupplier(rawCat);
            } else if (typeof rawCat === 'string' && rawCat.trim() !== '') {
                setSelectCategoriesForSupplier([rawCat]);
            } else {
                setSelectCategoriesForSupplier([]);
            }
        }
    }, [selectedSupplier]);

    const fallbackCategories = Array.from(
        new Set(
            allSuppliers.flatMap((s) =>
                Array.isArray(s.category) ? s.category : s.category ? [s.category] : []
            )
        )
    );
    const fallbackLeadTimes = Array.from(
        new Set(allSuppliers.map((s) => s.lead_time_days).filter(Boolean))
    );

    const filtersTitle = ["Categoria", "Prazo"];

    const filtersData = {
        "Categoria": suppliersEnums?.category?.length ? suppliersEnums.category : fallbackCategories,
        "Prazo": suppliersEnums?.lead_time_days?.length ? suppliersEnums.lead_time_days : fallbackLeadTimes,
    };

    const [selectedModalFilters, setSelectedModalFilters] = useState({
        "Categoria": null,
        "Prazo": null,
    });
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        async function get_enums() {
            try {
                const enums_suppliers = await getSuppliersEnums();
                setSuppliersEnums(enums_suppliers || {});
            } catch (error) {
                console.error("Erro ao carregar os dados dos formulários.", error);
            }
        }
        get_enums();
    }, []);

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
            maxHeight: '90vh',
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

    const [addCategorySelectIsClicked, setAddCategorySelectIsClicked] = useState(false);
    const fileRef = useRef(null);

    function handleButtonFile(){
        fileRef.current?.click();
    }

    const [documentUrl, setDocumentUrl] = useState('');
    const [fileName, setFileName] = useState('Nenhum arquivo selecionado.');

    async function handleFileClick(event) {
        const file = event.target.files[0];
        if(!file){
            return;
        }
        setFileName(file.name);
        try {
            const url = await uploadFile(file);
            setDocumentUrl(url);
        } catch (error) {
            console.error("Erro ao enviar arquivo: ", error);
            setFormError('Não foi possível enviar o arquivo.');
            setAlertType('error');
            setAlertModalIsOpen(true);
        }
    }

    async function handleRemoveFile() {
        setFileName('Nenhum arquivo selecionado.');
        setDocumentUrl('');
        setFormError('');
        if (fileRef.current) {
            fileRef.current.value = '';
        }
    }

    async function handleGetSuppliers() {
        if (!hasCached('suppliers:list')) setIsLoadingSuppliers(true);
        try {
            const suppliers = await getSuppliers();
            setAllSuppliers(suppliers || []);
        } catch (error) {
            console.error("Erro ao carregar fornecedores.", error);
        } finally {
            setIsLoadingSuppliers(false);
        }
    };

    useEffect(() => {
        handleGetSuppliers();
    }, []);

    const [search, setSearch] = useState('');

    const filteredSuppliers = allSuppliers.filter((supplier) => {
        if(search.trim() !== ''){
            const term = search.toLowerCase();
            const matchesCompanyName = supplier.company_name?.toLowerCase().includes(term);
            const matchesTradeName = supplier.trade_name?.toLowerCase().includes(term);

            if(!matchesCompanyName && !matchesTradeName){
                return false;
            }
        }

        if(selectedModalFilters["Categoria"]){
            const supCats = Array.isArray(supplier.category) ? supplier.category : [supplier.category];
            if(!supCats.includes(selectedModalFilters["Categoria"])){
                return false;
            }
        }

        if(selectedModalFilters["Prazo"]){
            if (supplier.lead_time_days !== selectedModalFilters["Prazo"]) {
                return false;
            }
        }

        return true;
    });
    const totalPages = Math.max(1, Math.ceil(filteredSuppliers.length / SUPPLIERS_PER_PAGE));
    const displayedPage = Math.min(currentPage, totalPages);
    const paginatedSuppliers = filteredSuppliers.slice(
        (displayedPage - 1) * SUPPLIERS_PER_PAGE,
        displayedPage * SUPPLIERS_PER_PAGE,
    );

    async function handleCreateSupplier(e){
        e.preventDefault();
        setFormError('');
        setFormSuccess('');
        setAlertType('');

        const formData = new FormData(e.target);

        const categoriesArray = Array.isArray(selectCategoriesForSupplier) 
            ? selectCategoriesForSupplier 
            : (selectCategoriesForSupplier ? [selectCategoriesForSupplier] : []);

        const payload = {
            company_name: String(formData.get('company_name_add_supplier') || '').trim(),
            trade_name: String(formData.get('trade_name_add_supplier') || '').trim(),
            cnpj: String(formData.get('cnpj_add_supplier') || '').trim(),
            phone: String(formData.get('phone_add_supplier') || '').replace(/\D/g, ''),
            email: String(formData.get('email_add_supplier') || '').trim(),
            adress: String(formData.get('adress_add_supplier') || '').trim(),
            category: categoriesArray, 
            url_document: documentUrl || '',
            lead_time_days: formData.get('lead_time_days_add_supplier'),
            resposible_name: String(formData.get('resposible_name_add_supplier') || '').trim(),
        };

        try {
            await createSuppliers(payload);
            await handleGetSuppliers();
            setCurrentPage(1);
            setCreateSupModalIsOpen(false);
            setSelectCategoriesForSupplier([]);
            setFormSuccess('Fornecedor adicionado com sucesso.');
            setAlertType('success');
            setAlertModalIsOpen(true);
            handleRemoveFile();
            e.target.reset();
        } catch(error) {
            setFormError(error.message || 'Erro interno no servidor ao criar fornecedor.');
            setAlertType('error');
            console.error(error.message);
            setAlertModalIsOpen(true);
        }
    }

    async function handleEditSupplier(e){
        e.preventDefault();
        setFormError('');
        setFormSuccess('');
        setAlertType('');

        const payload = {
            company_name: editFormData.company_name || '',
            trade_name: editFormData.trade_name || '',
            cnpj: editFormData.cnpj || '',
            phone: String(editFormData.phone || '').replace(/\D/g, ''),
            email: editFormData.email || '',
            adress: editFormData.adress || '',
            category: selectCategoriesForSupplier,
            url_document: documentUrl || selectedSupplier?.url_document || '',
            lead_time_days: editFormData.lead_time_days || '',
            resposible_name: editFormData.resposible_name || '',
        };

        try {
            await editSuppliers(payload, selectedSupplier.id);
            await handleGetSuppliers();
            setEditSupModalIsOpen(false);
            setEnableEditMode(false);
            setFormSuccess(`${payload.company_name} editado(a) com sucesso.`);
            setAlertType('success');
            setAlertModalIsOpen(true);
        } catch(error) {
            setFormError(error.message || 'Erro ao editar fornecedor.');
            console.error(error.message);
            setAlertType('error');
            setAlertModalIsOpen(true);
        }
    }

    async function handleDeleteSupplier(){
        setFormError('');
        setFormSuccess('');
        setAlertType('');

        try {
            await deleteSuppliers(selectedSupplier.id);
            await handleGetSuppliers();
            setEditSupModalIsOpen(false);
            setEnableEditMode(false);
            setFormSuccess(`${selectedSupplier.company_name} deletado(a) com sucesso.`);
            setAlertType('success');
            setAlertModalIsOpen(true);
        } catch(error) {
            setFormError(error.message || 'Erro ao excluir fornecedor.');
            console.error(error.message);
            setAlertType('error');
            setAlertModalIsOpen(true);
        }
    }

    return(
        <>
            <Header expanded={expanded} setExpand={setExpand} setHasInteracted={setHasInteracted}></Header>
            <main>
                <Sidebar expanded={expanded} hasInteracted={hasInteracted}></Sidebar>
                <div className="principal-menu-users">
                    <div className="top-container-users">
                        <div className="container suppliers-header-row">
                            <div className="suppliers-title-group" style={{display:'flex', flexDirection:'row', gap: 15, alignItems:'center'}}>
                                <button className="btn-back-base" onClick={()=>navigate(-1)}><ChevronLeft/></button>
                                <h1>Fornecedores</h1>
                            </div>
                            <div className="suppliers-actions-group" style={{display:'flex', flexDirection:'row', alignItems:'center', gap:15}}>
                                <button
                                    onClick={()=>{
                                        setSelectCategoriesForSupplier([]);
                                        handleRemoveFile();
                                        setCreateSupModalIsOpen(true);
                                    }}
                                    className='btn-plus-item sup'
                                    aria-label="Adicionar Fornecedor"
                                >
                                    <span className="btn-label-desktop">Adicionar Fornecedor</span>
                                    <Plus/>
                                </button>
                                <button
                                    onClick={()=>setModalFilterIsOpen(!filterModalIsOpen)}
                                    className="btn-funnel-base btn-plus-item blue-filter"
                                    aria-label="Filtrar"
                                >
                                    <span className="btn-label-desktop">Filtrar</span>
                                    <Funnel size={20}/>
                                </button>
                            </div>
                        </div>
                        <p className="suppliers-subtitle" style={{ color: '#777171ff' }}>Localize seus fornecedores e edite informações</p>
                    </div>
                    <div className="container-suppliers">
                        <table className="table"> 
                            <thead className="thead-style-sup tr-th-group">
                                <tr>
                                    <th className="suppliers-colors">EMPRESA</th>
                                    <th className="suppliers-colors">CATEGORIA</th>
                                    <th className="suppliers-colors">PRAZO</th>
                                    <th className="suppliers-colors">TELEFONE</th>
                                    <th className="suppliers-colors">EMAIL</th>
                                    <th className="suppliers-colors">INFORMAÇÕES</th>
                                </tr>
                            </thead>
                            <tbody>
                                {isLoadingSuppliers ? (
                                    <tr>
                                        <td colSpan="6" style={{ textAlign: 'center' }}>
                                            <p><LoadingMessage>Carregando fornecedores...</LoadingMessage></p>
                                        </td>
                                    </tr>
                                ) : filteredSuppliers.length !== 0 ? 
                                    paginatedSuppliers.map((sup, i)=>{
                                        const displayCategories = Array.isArray(sup.category) 
                                            ? sup.category.map(c => String(c).replaceAll('_', ' ')).join(', ')
                                            : String(sup.category || '').replaceAll('_', ' ');

                                        const displayLeadTime = sup.lead_time_days ? String(sup.lead_time_days).replaceAll('_', ' ') : '-';

                                        return (
                                            <tr className="tr-th-group" key={i}>
                                                <td>{sup.company_name}</td>
                                                <td>{displayCategories || '-'}</td>
                                                <td>{displayLeadTime}</td>
                                                <td>{formatBrazilianPhone(sup.phone)}</td>
                                                <td>{sup.email}</td>
                                                <td>
                                                    <button onClick={()=>{
                                                        setSelectedSupplier(sup);
                                                        setEditSupModalIsOpen(true);
                                                    }} className="see-more-sup">Ver mais</button>
                                                </td>
                                            </tr>
                                        );
                                    }) : (
                                        <tr>
                                            <td colSpan="6" style={{ textAlign: 'center' }}>
                                                <p>Nenhum fornecedor encontrado.</p>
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
                        totalItems={filteredSuppliers.length}
                        pageSize={SUPPLIERS_PER_PAGE}
                        onPageChange={setCurrentPage}
                    />
                </div>

                {/* MODAL DE CRIAÇÃO */}
                <Modal
                    isOpen={createSupModalIsOpen}
                    onRequestClose={()=>{
                        setCreateSupModalIsOpen(false);
                        setAddCategorySelectIsClicked(false);
                    }}
                    contentLabel="Criar Fornecedor"
                    shouldCloseOnOverlayClick={true}
                    style={modalStyle}
                >
                    <div className="top-container">
                        <div className="group-one-top-container">
                            <h2>Adicionar Fornecedor</h2>
                            <button onClick={()=>{
                                setCreateSupModalIsOpen(false);
                                setAddCategorySelectIsClicked(false);
                            }}>&times;</button>
                        </div>
                        <p style={{fontSize: 15, color: '#777171ff'}}>Adicione fornecedores à sua unidade.</p>
                    </div>
                    <form onSubmit={handleCreateSupplier} onClick={()=>addCategorySelectIsClicked && setAddCategorySelectIsClicked(false)}>
                        <div className="container-form">
                            {inputValues.map((item, index)=>(
                                item.model === 'input' ? (
                                    item.list ? (
                                        <div key={index} className="fields" style={{position:'relative'}}>
                                            <label>{item.label}</label>
                                            <div style={{display:'flex', flexDirection:'row', gap: '10px', alignItems:'center'}}>
                                                <ul className="input-select-model ul-list">
                                                    {selectCategoriesForSupplier.length <= 0 ? (
                                                        <p>Nenhuma categoria adicionada.</p>
                                                    ) : (
                                                        selectCategoriesForSupplier.map((categoria, idx)=>(
                                                            <li key={idx} className="li-style-model">
                                                                {String(categoria).replaceAll('_',' ')}
                                                                <button
                                                                    type="button"
                                                                    onClick={()=>setSelectCategoriesForSupplier(prev => prev.filter(c => c !== categoria))}
                                                                >&times;</button>
                                                            </li>
                                                        ))
                                                    )}                           
                                                </ul>
                                                <button 
                                                    className="add-category-ul-list"
                                                    type="button"
                                                    onClick={(e)=>{
                                                        e.stopPropagation();
                                                        setAddCategorySelectIsClicked(!addCategorySelectIsClicked);
                                                    }}
                                                >
                                                    <Plus/>
                                                </button>
                                            </div>
                                            {addCategorySelectIsClicked && (
                                                <ul className="add-categorie-select-sup">
                                                    {filtersData['Categoria']?.map((cat,i)=>(
                                                        <li key={i}>
                                                            <button
                                                                type="button"
                                                                onClick={(e)=>{
                                                                    e.stopPropagation();
                                                                    setSelectCategoriesForSupplier(prev => prev.includes(cat) ? prev : [...prev, cat]);
                                                                    setAddCategorySelectIsClicked(false);
                                                                }}
                                                            >{String(cat).replaceAll('_',' ')}</button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    ) : (
                                        item.type === 'file' ? (
                                            <div key={index} className="fields">
                                                <label>Contrato Assinado</label>
                                                <button type="button" onClick={handleButtonFile} className="btn-modal-file-users">
                                                    <input hidden onChange={handleFileClick} ref={fileRef} type="file"/>
                                                    <p>Adicionar arquivo</p>
                                                </button>
                                                <div className='file_name_style'>
                                                    <p style={{fontSize: 14, whiteSpace: 'nowrap'}}>{fileName}</p>
                                                    {fileName !== "Nenhum arquivo selecionado." && (
                                                        <button type="button" onClick={handleRemoveFile}>
                                                            <X color={'#3553b5'} size={15}/>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <div key={index} className="fields">
                                                <label>{item.label}</label>
                                                <input
                                                    className="input-select-model"
                                                    name={item.name}
                                                    type={item.type}
                                                    placeholder={item.placeholder}
                                                    maxLength={item.field === 'phone' ? 15 : undefined}
                                                    inputMode={item.field === 'phone' ? 'tel' : undefined}
                                                    onChange={item.field === 'phone'
                                                        ? (event) => { event.target.value = formatBrazilianPhone(event.target.value); }
                                                        : undefined}
                                                />
                                            </div>
                                        )
                                    )
                                ) : (
                                    <div key={index} className="fields">
                                        <label>{item.label}</label>
                                        <select className="input-select-model" name={item.name}>
                                            {filtersData["Prazo"].map((prazo, index)=>(
                                                <option key={index} value={prazo}>{String(prazo).replaceAll('_', ' ')}</option>
                                            ))}
                                        </select>
                                    </div>
                                )
                            ))}
                        </div>
                        <button className="btn-modal-submit" type="submit">Salvar</button>
                    </form>
                </Modal>

                {/* MODAL DE EDIÇÃO */}
                <Modal
                    isOpen={editSupModalIsOpen}
                    onRequestClose={()=>{
                        setEditSupModalIsOpen(false);
                        setEnableEditMode(false);
                        setAddCategorySelectIsClicked(false);
                    }}
                    contentLabel="Editar Fornecedor"
                    shouldCloseOnOverlayClick={true}
                    style={modalStyle}
                >
                    {(()=>{
                        const principal_edit_text = enableEditMode ? `Edite ${selectedSupplier?.company_name}` : `${selectedSupplier?.company_name}`;
                        const enable_edit_text = enableEditMode ? `Desabilitar Edição` : `Habilitar Edição`;
                        const subtitle_edit_text = enableEditMode ? `Edite os dados de ${selectedSupplier?.company_name}` : `Visualize os dados de ${selectedSupplier?.company_name}`;

                        return(
                            <>
                                <div className="top-container">
                                    <div className="group-one-top-container">
                                        <h2>{principal_edit_text}</h2>
                                        <button
                                            type="button"
                                            onClick={()=>setEnableEditMode(!enableEditMode)}
                                            style={{display:'flex', flexDirection:'row', alignItems:'center', gap:'10px', fontSize:'18px'}}
                                        >
                                            {enable_edit_text}<SquarePen/>
                                        </button>
                                        <button onClick={()=>{
                                            setEditSupModalIsOpen(false);
                                            setEnableEditMode(false);
                                            setAddCategorySelectIsClicked(false);
                                        }}>&times;</button>
                                    </div>
                                    <p style={{fontSize: 15, color: '#777171ff'}}>{subtitle_edit_text}</p>
                                </div>
                                <form onSubmit={handleEditSupplier}>
                                    <div className="container-form">
                                        {inputValues.map((item, index)=>(
                                            item.model === 'input' ? (
                                                item.list ? (
                                                    <div key={index} className="fields" style={{position:'relative'}}>
                                                        <label>{item.label}</label>
                                                        <div style={{display:'flex', flexDirection:'row', gap: '10px', alignItems:'center'}}>
                                                            <ul className="input-select-model ul-list">
                                                                {selectCategoriesForSupplier.length === 0 ? (
                                                                    <p>Nenhuma categoria foi adicionada.</p>
                                                                ) : 
                                                                selectCategoriesForSupplier.map((categoria, idx)=>(
                                                                    <li key={idx} className="li-style-model">
                                                                        {String(categoria).replaceAll('_',' ')} 
                                                                        {enableEditMode && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={()=>setSelectCategoriesForSupplier(prev => prev.filter(c => c !== categoria))}
                                                                            >&times;</button>
                                                                        )}
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                            {enableEditMode && (
                                                                <button 
                                                                    className="add-category-ul-list"
                                                                    type="button"
                                                                    onClick={(e)=>{
                                                                        e.stopPropagation();
                                                                        setAddCategorySelectIsClicked(!addCategorySelectIsClicked);
                                                                    }}
                                                                >
                                                                    <Plus/>
                                                                </button>
                                                            )}
                                                        </div>
                                                        {addCategorySelectIsClicked && enableEditMode && (
                                                            <ul className="add-categorie-select-sup">
                                                                {filtersData['Categoria']?.map((cat,i)=>(
                                                                    <li key={i}>
                                                                        <button
                                                                            type="button"
                                                                            onClick={(e)=>{
                                                                                e.stopPropagation();
                                                                                setSelectCategoriesForSupplier(prev => prev.includes(cat) ? prev : [...prev, cat]);
                                                                                setAddCategorySelectIsClicked(false);
                                                                            }}
                                                                        >{String(cat).replaceAll('_',' ')}</button>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        )}
                                                    </div>
                                                ) : (
                                                    item.type === 'file' ? (
                                                        <div key={index} className="fields">
                                                            <label>Contrato Assinado</label>
                                                            <button
                                                                type="button"
                                                                disabled={!enableEditMode}
                                                                onClick={handleButtonFile}
                                                                className="btn-modal-file-users"
                                                            >
                                                                <input hidden onChange={handleFileClick} ref={fileRef} type="file"/>
                                                                <p>Adicionar arquivo</p>
                                                            </button>
                                                            <div className='file_name_style'>
                                                                <p style={{fontSize: 14, whiteSpace: 'nowrap'}}>{fileName}</p>
                                                                {fileName !== "Nenhum arquivo selecionado." && enableEditMode && (
                                                                    <button type="button" onClick={handleRemoveFile}>
                                                                        <X color={'#3553b5'} size={15}/>
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div key={index} className="fields">
                                                            <label>{item.label}</label>
                                                            <input
                                                                className="input-select-model"
                                                                disabled={!enableEditMode}
                                                                value={item.field === 'phone'
                                                                    ? formatBrazilianPhone(editFormData[item.field] || '')
                                                                    : (editFormData[item.field] || '')}
                                                                onChange={(e) => {
                                                                    const nextValue = item.field === 'phone'
                                                                        ? formatBrazilianPhone(e.target.value)
                                                                        : e.target.value;
                                                                    setEditFormData(prev => ({ ...prev, [item.field]: nextValue }));
                                                                }}
                                                                type={item.type}
                                                                placeholder={item.placeholder}
                                                                maxLength={item.field === 'phone' ? 15 : undefined}
                                                            />
                                                        </div>
                                                    )
                                                )
                                            ) : (
                                                <div key={index} className="fields">
                                                    <label>{item.label}</label>
                                                    <select
                                                        className="input-select-model"
                                                        disabled={!enableEditMode}
                                                        value={editFormData[item.field] || ''}
                                                        onChange={(e) => setEditFormData(prev => ({ ...prev, [item.field]: e.target.value }))}
                                                    >
                                                        {filtersData["Prazo"].map((prazo, index)=>(
                                                            <option key={index} value={prazo}>{String(prazo).replaceAll('_', ' ')}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )
                                        ))}
                                    </div>
                                    {enableEditMode && (
                                        <div style={{display:'flex', flexDirection:'row', gap:'15px', marginTop:'15px'}}>
                                            <button className="btn-modal-submit" type="submit">Salvar alterações</button>
                                            <button
                                                type="button"
                                                onClick={handleDeleteSupplier}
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

export default Suppliers;