
import React, { useState, useRef } from 'react';
import { InventoryItem, LodgeData } from '../../types';
import { EditIcon, DeleteIcon } from '../Icons';
import AnimatedListItem from '../shared/AnimatedListItem';
import EmptyState from '../shared/EmptyState';
import { useLanguage } from '../../contexts/LanguageContext';

interface ManageLodgeKitchenProps {
    lodgeData: LodgeData;
    setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
    setConfirmModal: React.Dispatch<React.SetStateAction<{ isOpen: boolean; title: string; message: string; onConfirm: () => void; }>>;
}

const ManageLodgeKitchen: React.FC<ManageLodgeKitchenProps> = ({ lodgeData, setLodgeData, setConfirmModal }) => {
    const { t } = useLanguage();
    const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
    const [itemFormData, setItemFormData] = useState({ name: '', price: '' });
    const itemFormRef = useRef<HTMLFormElement>(null);

    const handleItemSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const price = parseFloat(itemFormData.price);
        if (itemFormData.name.trim() && !isNaN(price) && price >= 0) {
            if (editingItem) {
                setLodgeData(prev => ({ ...prev, inventory: prev.inventory.map(i => i.id === editingItem.id ? { ...i, name: itemFormData.name, price } : i) }));
                setEditingItem(null);
            } else {
                const newItem: InventoryItem = { id: `i-${Date.now()}`, name: itemFormData.name, price, stock: 0, input: 0, output: 0 };
                setLodgeData(prev => ({ ...prev, inventory: [...prev.inventory, newItem] }));
            }
            setItemFormData({ name: '', price: '' });
        }
    };

    const handleDeleteItem = (itemId: string) => {
        setConfirmModal({
            isOpen: true,
            title: t('delete'),
            message: t('delete_item_confirm'),
            onConfirm: () => {
                setLodgeData(prev => ({ ...prev, inventory: prev.inventory.filter(i => i.id !== itemId) }));
            }
        });
    };
    
    return (
        <div className="p-6 rounded-lg panel-glass space-y-4">
            <h4 className="text-2xl font-semibold mb-2 font-sans text-brand-cyan text-glow-cyan">{t('manage_kitchen_title')}</h4>
            <form ref={itemFormRef} onSubmit={handleItemSubmit} className="flex items-end gap-4 p-4 bg-brand-dark/30 rounded-lg">
                <div className="flex-grow"><label className="text-sm font-bold text-gray-400 block mb-2">{t('item_name')}</label><input type="text" name="name" value={itemFormData.name} onChange={e => setItemFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))} className="w-full px-3 py-2 rounded-md input-glow" required /></div>
                <div className="w-28"><label className="text-sm font-bold text-gray-400 block mb-2">{t('price')}</label><input type="number" name="price" value={itemFormData.price} onChange={e => setItemFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))} className="w-full px-3 py-2 rounded-md input-glow" required /></div>
                <button type="submit" className="h-10 px-4 font-bold rounded-md holographic-button">{editingItem ? t('update') : t('add')}</button>
                {editingItem && <button type="button" onClick={() => { setEditingItem(null); setItemFormData({name: '', price: ''})}} className="h-10 px-4 font-bold rounded-md liquid-crystal-button">{t('cancel')}</button>}
            </form>
            <div className="max-h-64 overflow-y-auto">
                 {lodgeData.inventory.length > 0 ? (
                    <table className="w-full text-left">
                        <tbody>
                            {lodgeData.inventory.map((item, index) => (
                                <AnimatedListItem key={item.id} index={index}>
                                    <tr className="border-b border-gray-700/50">
                                        <td className="p-3 font-semibold">{item.name}</td>
                                        <td className="p-3 font-mono text-brand-gold">${item.price.toFixed(2)}</td>
                                        <td className="p-3 text-right">
                                            <div className="flex justify-end space-x-4">
                                                <button onClick={() => { setEditingItem(item); setItemFormData({ name: item.name, price: item.price.toString() }); itemFormRef.current?.scrollIntoView({ behavior: 'smooth' }); }} className="text-gray-400 hover:text-brand-cyan"><EditIcon/></button>
                                                <button onClick={() => handleDeleteItem(item.id)} className="text-gray-400 hover:text-red-400"><DeleteIcon/></button>
                                            </div>
                                        </td>
                                    </tr>
                                </AnimatedListItem>
                            ))}
                        </tbody>
                    </table>
                 ) : (
                    <EmptyState title={t('no_items_found')} message={t('add_item_instruction')} />
                 )}
            </div>
        </div>
    );
};

export default ManageLodgeKitchen;
