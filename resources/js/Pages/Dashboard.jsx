import { Head, router, usePage } from '@inertiajs/react';
import { Fragment, useEffect, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import axios from 'axios';

function IngresarIngredienteForm({ onCancel }) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [type, setType] = useState('weight');
    const [unit, setUnit] = useState('g');
    const [submitting, setSubmitting] = useState(false);

    function handleSubmit(e) {
        e?.preventDefault();

        if (!name.trim()) {
            return;
        }

        setSubmitting(true);

        router.post(
            '/ingredientes',
            {
                name: name.trim(),
                description: description.trim() || null,
                type,
                unit,
            },
            {
                onSuccess: () => {
                    setName('');
                    setDescription('');
                    setType('weight');
                    setUnit('g');
                    onCancel?.();
                },
                onFinish: () => setSubmitting(false),
            },
        );
    }

    return (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-gray-200 bg-slate-50 p-6 shadow-sm">
            <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Ingresar ingrediente</h3>
                <p className="mt-1 text-sm text-gray-600">
                    Registra un ingrediente nuevo para usarlo después al crear comidas.
                </p>
            </div>

            <div className="space-y-5">
                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Nombre del ingrediente</label>
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        type="text"
                        placeholder="Ej. Tomate"
                        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    />
                </div>

                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Descripción</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows="3"
                        placeholder="Opcional: describe el ingrediente"
                        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">Tipo</label>
                        <select
                            value={type}
                            onChange={(e) => {
                                const nextType = e.target.value;
                                setType(nextType);
                                if (nextType === 'weight') setUnit('g');
                                if (nextType === 'volume') setUnit('ml');
                                if (nextType === 'unit') setUnit('unit');
                            }}
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                        >
                            <option value="weight">Peso</option>
                            <option value="volume">Volumen</option>
                            <option value="unit">Unidad</option>
                        </select>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">Unidad</label>
                        <select
                            value={unit}
                            onChange={(e) => setUnit(e.target.value)}
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                        >
                            {type === 'weight' ? (
                                <>
                                    <option value="g">gramos</option>
                                    <option value="kg">kilogramos</option>
                                </>
                            ) : type === 'volume' ? (
                                <>
                                    <option value="ml">mililitros</option>
                                    <option value="l">litros</option>
                                </>
                            ) : (
                                <>
                                    <option value="unit">unidad</option>
                                    <option value="docena">docena</option>
                                </>
                            )}
                        </select>
                    </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    <SecondaryButton type="button" onClick={onCancel} className="w-full sm:w-auto">
                        Cancelar
                    </SecondaryButton>
                    <PrimaryButton type="submit" className="w-full sm:w-auto" disabled={submitting || !name.trim()}>
                        {submitting ? 'Guardando...' : 'Guardar ingrediente'}
                    </PrimaryButton>
                </div>
            </div>
        </form>
    );
}

function IngresarComidaForm({ onCancel, ingredients = [] }) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [portions, setPortions] = useState('');
    const [time, setTime] = useState('');
    const [selectedIngredients, setSelectedIngredients] = useState([]);
    const [newIngredientName, setNewIngredientName] = useState('');
    const [submitting, setSubmitting] = useState(false);

    function toggleIngredient(ingredient) {
        setSelectedIngredients((prev) => {
            const exists = prev.some((item) => item.id === ingredient.id);

            if (exists) {
                return prev.filter((item) => item.id !== ingredient.id);
            }

            return [
                ...prev,
                {
                    id: ingredient.id,
                    name: ingredient.name,
                    quantity: '',
                    unit: ingredient.unit || 'unit',
                },
            ];
        });
    }

    function updateSelectedIngredient(id, field, value) {
        setSelectedIngredients((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
    }

    function handleCreateIngredient() {
        if (!newIngredientName.trim()) {
            return;
        }

        router.post('/ingredientes', { name: newIngredientName.trim(), type: 'unit', unit: 'unit' }, {
            preserveScroll: true,
            onSuccess: () => setNewIngredientName(''),
        });
    }

    function handleSubmit(e) {
        e?.preventDefault();
        setSubmitting(true);

        const payload = {
            name,
            description,
            portions,
            time,
            ingredients: selectedIngredients.map(({ id, name: ingredientName, quantity, unit }) => ({
                id,
                name: ingredientName,
                quantity,
                unit,
            })),
        };

        router.post('/comidas', payload, {
            onFinish: () => setSubmitting(false),
        });
    }

    const canSubmit = name.trim() && selectedIngredients.length > 0;

    return (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-gray-200 bg-slate-50 p-6 shadow-sm">
            <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Ingresar comida</h3>
                <p className="mt-1 text-sm text-gray-600">
                    Primero selecciona ingredientes ya registrados y luego guarda la comida.
                </p>
            </div>

            <div className="space-y-5">
                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Nombre de la comida</label>
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        type="text"
                        placeholder="Ej. Ensalada César"
                        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    />
                </div>

                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Descripción</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows="3"
                        placeholder="Opcional: describe la comida"
                        className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">Porciones</label>
                        <input
                            value={portions}
                            onChange={(e) => setPortions(e.target.value)}
                            type="number"
                            placeholder="Cantidad"
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">Tiempo de preparación</label>
                        <input
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            type="text"
                            placeholder="Ej. 15 min"
                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                        />
                    </div>
                </div>

                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-4">
                    <div className="flex items-center justify-between">
                        <h4 className="text-md font-medium text-gray-900">Ingredientes disponibles</h4>
                        <span className="text-sm text-gray-500">Selecciona al menos uno</span>
                    </div>

                    {ingredients.length === 0 ? (
                        <p className="mt-3 text-sm text-gray-600">
                            Todavía no hay ingredientes registrados. Crea uno primero para poder guardar una comida.
                        </p>
                    ) : (
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            {ingredients.map((ingredient) => {
                                const isSelected = selectedIngredients.some((item) => item.id === ingredient.id);

                                return (
                                    <label key={ingredient.id} className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-700">
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => toggleIngredient(ingredient)}
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <span className="font-medium text-gray-900">{ingredient.name}</span>
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </div>

                {selectedIngredients.length > 0 ? (
                    <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
                        <h4 className="text-md font-medium text-gray-900">Ingredientes seleccionados</h4>
                        {selectedIngredients.map((ingredient) => (
                            <div key={ingredient.id} className="grid gap-2 sm:grid-cols-3">
                                <div className="sm:col-span-1 rounded-xl border border-gray-200 bg-slate-50 px-3 py-2 text-sm font-medium text-gray-700">
                                    {ingredient.name}
                                </div>
                                <input
                                    value={ingredient.quantity}
                                    onChange={(e) => updateSelectedIngredient(ingredient.id, 'quantity', e.target.value)}
                                    placeholder="Cantidad"
                                    className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none"
                                />
                                <input
                                    value={ingredient.unit}
                                    onChange={(e) => updateSelectedIngredient(ingredient.id, 'unit', e.target.value)}
                                    placeholder="Unidad"
                                    className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none"
                                />
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-sm text-gray-500">Selecciona uno o más ingredientes para continuar.</p>
                )}

                <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-4">
                    <h4 className="text-md font-medium text-gray-900">Agregar nuevo ingrediente</h4>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                        <input
                            value={newIngredientName}
                            onChange={(e) => setNewIngredientName(e.target.value)}
                            type="text"
                            placeholder="Ej. Tomate"
                            className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none"
                        />
                        <button
                            type="button"
                            onClick={handleCreateIngredient}
                            className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white"
                        >
                            Guardar ingrediente
                        </button>
                    </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    <SecondaryButton type="button" onClick={onCancel} className="w-full sm:w-auto">
                        Cancelar
                    </SecondaryButton>
                    <PrimaryButton type="submit" className="w-full sm:w-auto" disabled={submitting || !canSubmit}>
                        {submitting ? 'Guardando...' : 'Guardar comida'}
                    </PrimaryButton>
                </div>
            </div>
        </form>
    );
}

export default function Dashboard({ ingredients = [], meals = [] }) {
    const { flash = {}, errors = {} } = usePage().props;
    const [activeView, setActiveView] = useState('dashboard');
    const [alertMessage, setAlertMessage] = useState(flash?.success || '');
    const [alertError, setAlertError] = useState(errors?.name || '');
    const [selectedMealIds, setSelectedMealIds] = useState([]);
    const [mealQuantities, setMealQuantities] = useState({});
    const [calculationSummary, setCalculationSummary] = useState('');
    const [isCalculating, setIsCalculating] = useState(false);
    const [mealSearch, setMealSearch] = useState('');
    const [ingredientSearch, setIngredientSearch] = useState('');
    const [unitMode, setUnitMode] = useState('auto');
    const [expandedIngredientIndex, setExpandedIngredientIndex] = useState(null);
    const [copyStatus, setCopyStatus] = useState('');
    const [calculationHistory, setCalculationHistory] = useState([]);
    const [historyView, setHistoryView] = useState('overview');
    const [selectedHistory, setSelectedHistory] = useState(null);
    const [historySearch, setHistorySearch] = useState('');

    useEffect(() => {
        setAlertMessage(flash?.success || '');
        setAlertError(errors?.name || '');
    }, [flash, errors]);

    useEffect(() => {
        const loadHistory = async () => {
            try {
                const response = await axios.get('/historial/calculos');
                setCalculationHistory(response.data.histories ?? []);
            } catch (error) {
                console.error('Error al cargar el historial', error);
            }
        };

        if (activeView === 'dashboard') {
            loadHistory();
        }
    }, [activeView]);

    const selectedMeals = meals.filter((meal) => selectedMealIds.includes(meal.id));
    const filteredMeals = mealSearch
        ? meals.filter((meal) => {
            const search = mealSearch.trim().toLowerCase();
            return (
                meal.name.toLowerCase().includes(search) ||
                (meal.description || '').toLowerCase().includes(search)
            );
        })
        : meals;

    const toggleMealSelection = (mealId) => {
        setSelectedMealIds((prev) =>
            prev.includes(mealId) ? prev.filter((id) => id !== mealId) : [...prev, mealId],
        );
        setMealQuantities((prev) => ({
            ...prev,
            [mealId]: prev[mealId] ?? 1,
        }));
    };

    const updateMealQuantity = (mealId, value) => {
        const parsed = Number(value);
        setMealQuantities((prev) => ({
            ...prev,
            [mealId]: Number.isFinite(parsed) && parsed > 0 ? parsed : 1,
        }));
    };

    const handleCalculateIngredients = async () => {
    if (selectedMeals.length === 0) {
        setCalculationSummary(
            'Selecciona una o más comidas guardadas para calcular sus ingredientes.'
        );
        return;
    }

    setIsCalculating(true);
    setCalculationSummary('');
    setCopyStatus('');
    setExpandedIngredientIndex(null);

    try {
        const response = await axios.post('/calculos/ingredientes', {
            meals: selectedMeals.map((meal) => ({
                id: meal.id,
                quantity: Number(mealQuantities[meal.id] || 1),
            })),
        });

        const payload = response.data.summary;

        if (!payload) {
            setCalculationSummary('No se pudo generar el resumen.');
            return;
        }

        setCalculationSummary({
            meals: selectedMeals.map((meal) => meal.name),
            rows: payload.rows ?? [],
        });
    } catch (error) {
        console.error(error);
        setCalculationSummary('No se pudo generar el resumen.');
    } finally {
        setIsCalculating(false);
    }
};

    const formatQuantity = (quantity, unit) => {
        const amount = Number(quantity) || 0;

        if (unit === 'g' && amount >= 1000) {
            return `${(amount / 1000).toFixed(2)} kg`;
        }

        if (unit === 'ml' && amount >= 1000) {
            return `${(amount / 1000).toFixed(2)} L`;
        }

        if (unit === 'unit' && amount === 1) {
            return `${amount} unidad`;
        }

        return `${amount.toFixed(2)} ${unit || 'unidad'}`;
    };

    const calculationRows = typeof calculationSummary !== 'string' ? calculationSummary.rows : [];
    const filteredRows = ingredientSearch
        ? calculationRows.filter((row) => row.name.toLowerCase().includes(ingredientSearch.toLowerCase()))
        : calculationRows;

    const filteredHistories = historySearch
        ? calculationHistory.filter((history) => {
            const searchLower = historySearch.toLowerCase();
            const mealMatches = history.meals.some((item) => item.name.toLowerCase().includes(searchLower));
            return mealMatches || history.created_at.includes(searchLower);
        })
        : calculationHistory;

    const handleCopyIngredients = async () => {
        if (!filteredRows.length) {
            return;
        }

        const textToCopy = filteredRows
            .map((row) => `${row.name}: ${formatQuantity(row.quantity, row.unit)}`)
            .join('\n');

        try {
            await navigator.clipboard.writeText(textToCopy);
            setCopyStatus('Lista copiada al portapapeles.');
            setTimeout(() => setCopyStatus(''), 2500);
        } catch {
            setCopyStatus('No se pudo copiar. Usa Ctrl+C.');
        }
    };

    const loadHistoryDetail = async (historyId) => {
        try {
            const response = await axios.get(`/historial/calculos/${historyId}`);
            setSelectedHistory(response.data.history ?? null);
            setHistoryView('detail');
        } catch (error) {
            console.error('Error al cargar detalle del historial', error);
        }
    };

    const repeatCalculation = (history) => {
        if (!history) {
            return;
        }

        const selectedIds = history.meals.map((item) => item.id);
        setSelectedMealIds(selectedIds);
        setMealQuantities(history.meals.reduce((acc, item) => ({ ...acc, [item.id]: item.quantity }), {}));
        setCalculationSummary({
            meals: history.meals.map((item) => item.name),
            rows: history.summary.rows ?? [],
        });
        setHistoryView('overview');
        setSelectedHistory(null);
        setAlertMessage('Cálculo cargado desde el historial. Revisa los resultados.');
    };

    const title = activeView === 'dashboard' ? 'Dashboard' : activeView === 'ingresar' ? 'Ingresar comida' : 'Ingresar ingrediente';
    const subtitle =
        activeView === 'dashboard'
            ? 'Selecciona una acción para comenzar.'
            : activeView === 'ingresar'
              ? 'Completa el formulario para ingresar una nueva comida.'
              : 'Registra un ingrediente nuevo para usarlo en tus comidas.';

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-xl font-semibold leading-tight text-gray-800">{title}</h2>
                        <p className="mt-1 text-sm text-gray-600">{subtitle}</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveView('dashboard')}
                            className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                                activeView === 'dashboard'
                                    ? 'bg-gray-900 text-white shadow-sm'
                                    : 'bg-white text-gray-700 shadow-sm ring-1 ring-inset ring-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            Dashboard
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveView('ingresar')}
                            className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                                activeView === 'ingresar'
                                    ? 'bg-indigo-600 text-white shadow-sm'
                                    : 'bg-white text-gray-700 shadow-sm ring-1 ring-inset ring-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            Ingresar comida
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveView('ingrediente')}
                            className={`inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                                activeView === 'ingrediente'
                                    ? 'bg-emerald-600 text-white shadow-sm'
                                    : 'bg-white text-gray-700 shadow-sm ring-1 ring-inset ring-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            Ingresar ingrediente
                        </button>
                    </div>
                </div>
            }
        >
            <Head title="Dashboard" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
                    {alertMessage ? (
                        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-sm">
                            {alertMessage}
                        </div>
                    ) : null}

                    {alertError ? (
                        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-sm">
                            {alertError}
                        </div>
                    ) : null}

                    <div className="overflow-hidden bg-white shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            {activeView === 'dashboard' ? (
                                <div className="space-y-6">
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-900">
                                            Acciones rápidas
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-600">
                                            Usa estos botones para administrar tu comida e ingredientes.
                                        </p>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                        <button
                                            type="button"
                                            onClick={() => setActiveView('ingresar')}
                                            className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-500"
                                        >
                                            Ingresar comida
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setActiveView('ingrediente')}
                                            className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-500"
                                        >
                                            Ingresar ingrediente
                                        </button>

                                        <button
                                            type="button"
                                            className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-slate-500"
                                        >
                                            Buscar
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleCalculateIngredients}
                                            className="inline-flex items-center justify-center rounded-xl border border-transparent bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-500"
                                            disabled={isCalculating}
                                        >
                                            {isCalculating ? 'Calculando...' : 'Calcular ingredientes'}
                                        </button>
                                    </div>

                                    <div className="rounded-2xl border border-gray-200 bg-slate-50 p-4">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <h3 className="text-lg font-semibold text-gray-900">Comidas almacenadas</h3>
                                                <p className="mt-1 text-sm text-gray-600">
                                                    Busca entre tus comidas guardadas y luego calcula sus ingredientes.
                                                </p>
                                            </div>
                                            <input
                                                value={mealSearch}
                                                onChange={(event) => setMealSearch(event.target.value)}
                                                placeholder="Buscar comida"
                                                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 sm:max-w-xs"
                                            />
                                        </div>

                                        {filteredMeals.length === 0 ? (
                                            <p className="mt-4 text-sm text-gray-600">
                                                No se encontró ninguna comida con ese nombre.
                                            </p>
                                        ) : (
                                            <div className="mt-4 grid gap-3 md:grid-cols-2">
                                                {filteredMeals.map((meal) => {
                                                    const isSelected = selectedMealIds.includes(meal.id);

                                                    return (
                                                        <button
                                                            key={meal.id}
                                                            type="button"
                                                            onClick={() => toggleMealSelection(meal.id)}
                                                            className={`rounded-2xl border p-4 text-left transition ${
                                                                isSelected
                                                                    ? 'border-indigo-400 bg-indigo-50 shadow-sm'
                                                                    : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                                                            }`}
                                                        >
                                                            <div className="flex items-center justify-between">
                                                                <h4 className="text-sm font-semibold text-gray-900">{meal.name}</h4>
                                                                {isSelected ? (
                                                                    <span className="rounded-full bg-indigo-600 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                                                                        Seleccionada
                                                                    </span>
                                                                ) : null}
                                                            </div>
                                                            <p className="mt-2 text-sm text-gray-600">{meal.description || 'Sin descripción'}</p>
                                                            <div className="mt-3 text-xs text-gray-500">
                                                                <div>Porciones: {meal.portions || '—'}</div>
                                                                <div>Tiempo: {meal.time || '—'}</div>
                                                            </div>
                                                            <div className="mt-3">
                                                                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                                                                    Preparaciones
                                                                </label>
                                                                <input
                                                                    type="number"
                                                                    min="1"
                                                                    value={mealQuantities[meal.id] ?? 1}
                                                                    onClick={(event) => event.stopPropagation()}
                                                                    onChange={(event) => updateMealQuantity(meal.id, event.target.value)}
                                                                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 outline-none"
                                                                />
                                                            </div>
                                                            <div className="mt-3 flex flex-wrap gap-2">
                                                                {meal.ingredients?.slice(0, 3).map((ingredient, index) => (
                                                                    <span key={`${meal.id}-${ingredient.id || index}`} className="rounded-full bg-slate-200 px-2 py-1 text-[11px] text-slate-700">
                                                                        {ingredient.name}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {filteredHistories.length > 0 ? (
                                        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-700">
                                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                                <div>
                                                    <h4 className="font-semibold text-gray-900">Historial de cálculos</h4>
                                                    <p className="mt-1 text-sm text-gray-600">Revisa resultados guardados y repite un cálculo rápido.</p>
                                                </div>
                                                <input
                                                    value={historySearch}
                                                    onChange={(event) => setHistorySearch(event.target.value)}
                                                    placeholder="Buscar historial"
                                                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 sm:w-auto"
                                                />
                                            </div>
                                            <div className="mt-4 grid gap-4 lg:grid-cols-2">
                                                {filteredHistories.map((history) => (
                                                    <div key={history.id} className="rounded-2xl border border-gray-200 bg-slate-50 p-4 shadow-sm">
                                                        <div className="flex items-start justify-between gap-4">
                                                            <div>
                                                                <div className="text-sm font-semibold text-gray-900">{history.created_at}</div>
                                                                <div className="mt-1 text-sm text-gray-600">
                                                                    Comidas: {history.meals.map((item) => item.name).join(', ')}
                                                                </div>
                                                                <div className="mt-2 text-xs text-gray-500">
                                                                    {history.summary.rows.length} ingredientes
                                                                </div>
                                                            </div>
                                                            <div className="flex flex-col gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => loadHistoryDetail(history.id)}
                                                                    className="rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-slate-900 ring-1 ring-slate-200 transition hover:bg-slate-100"
                                                                >
                                                                    Ver detalle
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => repeatCalculation(history)}
                                                                    className="rounded-2xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                                                                >
                                                                    Repetir
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : null}

                                    {historyView === 'detail' && selectedHistory ? (
                                        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-700">
                                            <div className="flex items-center justify-between gap-4">
                                                <div>
                                                    <h4 className="font-semibold text-gray-900">Detalle del historial</h4>
                                                    <p className="mt-1 text-sm text-gray-600">Calculado el {selectedHistory.created_at}</p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setHistoryView('overview')}
                                                    className="rounded-2xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                                                >
                                                    Volver
                                                </button>
                                            </div>
                                            <div className="mt-4 space-y-4">
                                                <div>
                                                    <h5 className="text-sm font-semibold text-gray-900">Comidas</h5>
                                                    <div className="mt-2 text-sm text-gray-600">
                                                        {selectedHistory.meals.map((item) => (
                                                            <div key={item.id}>{item.name} x {item.quantity}</div>
                                                        ))}
                                                    </div>
                                                </div>
                                                <div>
                                                    <h5 className="text-sm font-semibold text-gray-900">Ingredientes resultantes</h5>
                                                    <div className="mt-2 space-y-2 rounded-2xl border border-gray-200 bg-slate-50 p-3">
                                                        {selectedHistory.summary.rows.map((ingredient, index) => (
                                                            <div key={`${ingredient.name}-${index}`} className="flex items-center justify-between text-sm text-gray-700">
                                                                <span>{ingredient.name}</span>
                                                                <span>{formatQuantity(ingredient.quantity, ingredient.unit)}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}

                                    {calculationSummary ? (
                                        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-700">
                                            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                                <div>
                                                    <h4 className="font-semibold text-gray-900">Resultado del cálculo</h4>
                                                    <p className="mt-1 text-sm text-gray-600">
                                                        {typeof calculationSummary === 'string'
                                                            ? calculationSummary
                                                            : `Comidas seleccionadas: ${calculationSummary.meals.join(', ')}`}
                                                    </p>
                                                </div>

                                                {typeof calculationSummary !== 'string' ? (
                                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                                        <div className="rounded-2xl border border-gray-200 bg-slate-50 px-3 py-2 text-sm text-gray-700">
                                                            Ingredientes: {filteredRows.length}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={handleCopyIngredients}
                                                            className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                                                        >
                                                            Copiar lista
                                                        </button>
                                                    </div>
                                                ) : null}
                                            </div>

                                            {typeof calculationSummary !== 'string' ? (
                                                <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_auto]">
                                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                        <input
                                                            value={ingredientSearch}
                                                            onChange={(event) => setIngredientSearch(event.target.value)}
                                                            placeholder="Buscar ingrediente"
                                                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 sm:max-w-xs"
                                                        />
                                                        <select
                                                            value={unitMode}
                                                            onChange={(event) => setUnitMode(event.target.value)}
                                                            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 sm:w-auto"
                                                        >
                                                            <option value="auto">Auto</option>
                                                            <option value="base">Base</option>
                                                            <option value="friendly">Legible</option>
                                                        </select>
                                                    </div>

                                                    {copyStatus ? (
                                                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                                                            {copyStatus}
                                                        </div>
                                                    ) : null}
                                                </div>
                                            ) : null}

                                            {typeof calculationSummary !== 'string' ? (
                                                <div className="mt-4 overflow-hidden rounded-2xl border border-gray-200">
                                                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                                                        <thead className="bg-slate-50">
                                                            <tr>
                                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Ingrediente</th>
                                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Cantidad</th>
                                                                <th className="px-4 py-3 text-left font-semibold text-gray-700">Unidad</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-100 bg-white">
                                                            {filteredRows.map((ingredient, index) => {
                                                                const quantity = Number(ingredient.quantity) || 0;
                                                                const showQuantity = unitMode === 'base'
                                                                    ? `${quantity.toFixed(2)} ${ingredient.unit || 'unidad'}`
                                                                    : formatQuantity(quantity, ingredient.unit);
                                                                const isExpanded = expandedIngredientIndex === index;

                                                                return (
                                                                    <Fragment key={`${ingredient.name}-${index}`}>
                                                                        <tr
                                                                            className="cursor-pointer hover:bg-slate-50"
                                                                            onClick={() => setExpandedIngredientIndex(isExpanded ? null : index)}
                                                                        >
                                                                            <td className="px-4 py-3 font-medium text-gray-900">{ingredient.name}</td>
                                                                            <td className="px-4 py-3 text-gray-700">{showQuantity}</td>
                                                                            <td className="px-4 py-3 text-gray-700">{ingredient.unit || 'unidad'}</td>
                                                                        </tr>
                                                                        {isExpanded ? (
                                                                            <tr className="bg-slate-50">
                                                                                <td colSpan="3" className="px-4 py-3 text-sm text-gray-600">
                                                                                    Haz clic para ocultar/mostrar el detalle. Valor normalizado base: {quantity.toFixed(2)} {ingredient.unit || 'unidad'}.
                                                                                </td>
                                                                            </tr>
                                                                        ) : null}
                                                                    </Fragment>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ) : null}
                                        </div>
                                    ) : null}
                                </div>
                            ) : activeView === 'ingresar' ? (
                                <IngresarComidaForm onCancel={() => setActiveView('dashboard')} ingredients={ingredients} />
                            ) : (
                                <IngresarIngredienteForm onCancel={() => setActiveView('dashboard')} />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
