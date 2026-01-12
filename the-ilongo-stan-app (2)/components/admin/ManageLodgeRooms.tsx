
import React, { useState, useRef } from 'react';
import { Room, LodgeData } from '../../types';
import { EditIcon, DeleteIcon } from '../Icons';
import AnimatedListItem from '../shared/AnimatedListItem';
import EmptyState from '../shared/EmptyState';
import { useLanguage } from '../../contexts/LanguageContext';

interface ManageLodgeRoomsProps {
    lodgeData: LodgeData;
    setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
    setConfirmModal: React.Dispatch<React.SetStateAction<{ isOpen: boolean; title: string; message: string; onConfirm: () => void; }>>;
}

const ManageLodgeRooms: React.FC<ManageLodgeRoomsProps> = ({ lodgeData, setLodgeData, setConfirmModal }) => {
    const { t } = useLanguage();
    const [editingRoom, setEditingRoom] = useState<Room | null>(null);
    const [roomFormData, setRoomFormData] = useState({ name: '', price: '' });
    const roomFormRef = useRef<HTMLFormElement>(null);

    const handleRoomSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const price = parseFloat(roomFormData.price);
        if (roomFormData.name.trim() && !isNaN(price) && price > 0) {
            if (editingRoom) {
                setLodgeData(prev => ({ ...prev, rooms: prev.rooms.map(r => r.id === editingRoom.id ? { ...r, name: roomFormData.name, price } : r) }));
                setEditingRoom(null);
            } else {
                const newRoom: Room = { id: `r-${Date.now()}`, name: roomFormData.name, price };
                setLodgeData(prev => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
            }
            setRoomFormData({ name: '', price: '' });
        }
    };

    const handleDeleteRoom = (roomId: string) => {
        setConfirmModal({
            isOpen: true,
            title: t('delete_lodge'), // Reusing standard delete title or create specific if needed
            message: t('delete_room_confirm'),
            onConfirm: () => {
                setLodgeData(prev => ({ ...prev, rooms: prev.rooms.filter(r => r.id !== roomId) }));
            }
        });
    };
    
    return (
        <div className="p-6 rounded-lg panel-glass space-y-4">
            <h4 className="text-2xl font-semibold mb-2 font-sans text-brand-cyan text-glow-cyan">{t('manage_rooms_title')}</h4>
            <form ref={roomFormRef} onSubmit={handleRoomSubmit} className="flex items-end gap-4 p-4 bg-brand-dark/30 rounded-lg">
                <div className="flex-grow"><label className="text-sm font-bold text-gray-400 block mb-2">{t('room_name')}</label><input type="text" name="name" value={roomFormData.name} onChange={e => setRoomFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))} className="w-full px-3 py-2 rounded-md input-glow" required /></div>
                <div className="w-28"><label className="text-sm font-bold text-gray-400 block mb-2">{t('price')}</label><input type="number" name="price" value={roomFormData.price} onChange={e => setRoomFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))} className="w-full px-3 py-2 rounded-md input-glow" required /></div>
                <button type="submit" className="h-10 px-4 font-bold rounded-md holographic-button">{editingRoom ? t('update') : t('add')}</button>
                {editingRoom && <button type="button" onClick={() => { setEditingRoom(null); setRoomFormData({name: '', price: ''})}} className="h-10 px-4 font-bold rounded-md liquid-crystal-button">{t('cancel')}</button>}
            </form>
            <div className="max-h-64 overflow-y-auto">
                {lodgeData.rooms.length > 0 ? (
                    <table className="w-full text-left">
                        <tbody>
                            {lodgeData.rooms.map((room, index) => (
                                <AnimatedListItem key={room.id} index={index}>
                                    <tr className="border-b border-gray-700/50">
                                        <td className="p-3 font-semibold">{room.name}</td>
                                        <td className="p-3 font-mono text-brand-gold">${room.price.toFixed(2)}</td>
                                        <td className="p-3 text-right">
                                            <div className="flex justify-end space-x-4">
                                                <button onClick={() => { setEditingRoom(room); setRoomFormData({ name: room.name, price: room.price.toString() }); roomFormRef.current?.scrollIntoView({ behavior: 'smooth' }); }} className="text-gray-400 hover:text-brand-cyan"><EditIcon/></button>
                                                <button onClick={() => handleDeleteRoom(room.id)} className="text-gray-400 hover:text-red-400"><DeleteIcon/></button>
                                            </div>
                                        </td>
                                    </tr>
                                </AnimatedListItem>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <EmptyState title={t('no_rooms_found')} message={t('add_room_instruction')} />
                )}
            </div>
        </div>
    );
};

export default ManageLodgeRooms;
